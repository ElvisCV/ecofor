import { NextRequest, NextResponse } from "next/server"
import { withAuth, AuthSession } from "@/lib/middleware/auth"
import { prisma, BusinessLogicError } from "@/lib"
import { z } from "zod"

const validateStockSchema = z.object({
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().min(1)
  })).min(1)
})

async function validateStockHandler(request: NextRequest, session: AuthSession) {
  try {
    const body = await request.json()
    const { items } = validateStockSchema.parse(body)

    // Validar stock de todos los productos
    const stockErrors: Array<{ productId: string; productName: string; available: number; requested: number }> = []
    
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        select: {
          id: true,
          name: true,
          stock: true,
          active: true
        }
      })

      if (!product) {
        stockErrors.push({
          productId: item.productId,
          productName: 'Producto no encontrado',
          available: 0,
          requested: item.quantity
        })
        continue
      }

      if (!product.active) {
        stockErrors.push({
          productId: item.productId,
          productName: product.name,
          available: 0,
          requested: item.quantity
        })
        continue
      }

      if (product.stock < item.quantity) {
        stockErrors.push({
          productId: item.productId,
          productName: product.name,
          available: product.stock,
          requested: item.quantity
        })
      }
    }

    if (stockErrors.length > 0) {
      const errorMessages = stockErrors.map(err => 
        `${err.productName}: Disponible ${err.available}, Solicitado ${err.requested}`
      ).join('; ')

      return NextResponse.json({
        valid: false,
        error: `Stock insuficiente: ${errorMessages}`,
        details: stockErrors
      }, { status: 400 })
    }

    return NextResponse.json({
      valid: true,
      message: 'Stock suficiente para todos los productos'
    })

  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({
        valid: false,
        error: 'Datos inválidos',
        details: error.errors
      }, { status: 400 })
    }

    console.error('Error validando stock:', error)
    return NextResponse.json({
      valid: false,
      error: 'Error al validar stock'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const withMiddleware = withAuth(validateStockHandler, { requireValidated: true })
  return await withMiddleware(request)
}

