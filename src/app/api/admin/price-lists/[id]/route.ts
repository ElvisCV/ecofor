/**
 * Endpoints para gestión de una lista de precios específica
 * 
 * GET    /api/admin/price-lists/[id]  - Obtener lista
 * PATCH  /api/admin/price-lists/[id]  - Actualizar lista
 * DELETE /api/admin/price-lists/[id]  - Eliminar lista
 */

import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { PriceListService } from "@/services/priceListService"
import { z } from "zod"

const updatePriceListSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  type: z.enum(['STANDARD', 'WHOLESALE', 'CUSTOM', 'PROMOTIONAL']).optional(),
  active: z.boolean().optional(),
  isDefault: z.boolean().optional()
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

    const { id } = await params
    const priceList = await PriceListService.getPriceListById(id)

    return NextResponse.json({ priceList })
  } catch (error: any) {
    if (error.name === 'NotFoundError') {
      return NextResponse.json(
        { error: error.message },
        { status: 404 }
      )
    }

    console.error('[PRICE LIST] Error:', error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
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

    const { id } = await params
    const body = await request.json()
    const validatedData = updatePriceListSchema.parse(body)

    const priceList = await PriceListService.updatePriceList(id, validatedData)

    return NextResponse.json({ priceList })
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

    console.error('[PRICE LIST] Error:', error)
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

    const { id } = await params
    await PriceListService.deletePriceList(id)

    return NextResponse.json({ message: "Lista de precios eliminada" })
  } catch (error: any) {
    if (error.name === 'NotFoundError') {
      return NextResponse.json(
        { error: error.message },
        { status: 404 }
      )
    }

    console.error('[PRICE LIST] Error:', error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}



