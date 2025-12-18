/**
 * Endpoints para gestión de precios de productos en una lista
 * 
 * POST   /api/admin/price-lists/[id]/products  - Agregar/actualizar precio
 * PATCH  /api/admin/price-lists/[id]/products/[priceId]  - Actualizar precio
 * DELETE /api/admin/price-lists/[id]/products/[priceId]  - Eliminar precio
 */

import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { PriceListService } from "@/services/priceListService"
import { z } from "zod"

const createProductPriceSchema = z.object({
  productId: z.string().min(1, "ID de producto requerido"),
  price: z.number().positive("El precio debe ser positivo"),
  minQuantity: z.number().int().positive().optional(),
  maxQuantity: z.number().int().positive().optional()
})

const updateProductPriceSchema = z.object({
  price: z.number().positive().optional(),
  minQuantity: z.number().int().positive().optional(),
  maxQuantity: z.number().int().positive().nullable().optional(),
  active: z.boolean().optional()
})

interface RouteParams {
  params: Promise<{ id: string }>
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const { id: priceListId } = await params

    // Obtener productos de la lista usando el servicio
    const productPrices = await PriceListService.getProductsInPriceList(priceListId)

    // Convertir Decimal a number para JSON
    const formattedPrices = productPrices.map(pp => ({
      ...pp,
      price: Number(pp.price),
      product: pp.product
    }))

    return NextResponse.json({ productPrices: formattedPrices })
  } catch (error) {
    if (error instanceof Error && error.name === 'NotFoundError') {
      return NextResponse.json(
        { error: error.message },
        { status: 404 }
      )
    }

    console.error('[GET PRODUCT PRICES] Error:', error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const { id: priceListId } = await params
    const body = await request.json()
    const validatedData = createProductPriceSchema.parse(body)

    const productPrice = await PriceListService.addProductPrice(
      priceListId,
      validatedData
    )

    return NextResponse.json({ productPrice }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.issues },
        { status: 400 }
      )
    }

    if (error instanceof Error && error.name === 'NotFoundError') {
      return NextResponse.json(
        { error: error.message },
        { status: 404 }
      )
    }

    console.error('[PRODUCT PRICE] Error:', error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}



