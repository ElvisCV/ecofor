/**
 * Endpoints para actualizar/eliminar precio específico
 */

import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { PriceListService } from "@/services/priceListService"
import { z } from "zod"

const updateProductPriceSchema = z.object({
  price: z.number().positive().optional(),
  minQuantity: z.number().int().positive().optional(),
  maxQuantity: z.number().int().positive().nullable().optional(),
  active: z.boolean().optional()
})

interface RouteParams {
  params: Promise<{ id: string; priceId: string }>
}

export async function PATCH(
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

    const { priceId } = await params
    const body = await request.json()
    const validatedData = updateProductPriceSchema.parse(body)

    const productPrice = await PriceListService.updateProductPrice(
      priceId,
      validatedData
    )

    return NextResponse.json({ productPrice })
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

export async function DELETE(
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

    const { priceId } = await params
    await PriceListService.deleteProductPrice(priceId)

    return NextResponse.json({ message: "Precio eliminado" })
  } catch (error: any) {
    if (error.name === 'NotFoundError') {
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



