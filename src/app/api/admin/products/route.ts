import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'VENDEDOR')) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const includeInactive = searchParams.get('includeInactive') === 'true'

    // Obtener productos
    const products = await prisma.product.findMany({
      where: {
        ...(includeInactive ? {} : { active: true }),
        deletedAt: null
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      },
      orderBy: [
        { featured: 'desc' },
        { name: 'asc' }
      ]
    })

    // Convertir Decimal a number
    const formattedProducts = products.map(product => ({
      id: product.id,
      name: product.name,
      sku: product.sku,
      basePrice: Number(product.basePrice),
      stock: product.stock,
      featured: product.featured,
      active: product.active,
      category: product.category
    }))

    return NextResponse.json({
      products: formattedProducts,
      count: formattedProducts.length
    })

  } catch (error) {
    console.error('[ADMIN PRODUCTS] Error:', error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}

