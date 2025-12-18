/**
 * Endpoints para gestión de listas de precios
 * 
 * GET    /api/admin/price-lists      - Obtener todas las listas
 * POST   /api/admin/price-lists      - Crear nueva lista
 */

import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { PriceListService } from "@/services/priceListService"
import { z } from "zod"

const createPriceListSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  description: z.string().optional(),
  type: z.enum(['STANDARD', 'WHOLESALE', 'CUSTOM', 'PROMOTIONAL']),
  isDefault: z.boolean().optional()
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') as any
    const active = searchParams.get('active')

    const priceLists = await PriceListService.getAllPriceLists({
      type: type || undefined,
      active: active ? active === 'true' : undefined
    })

    return NextResponse.json({ priceLists })
  } catch (error) {
    console.error('[PRICE LISTS] Error:', error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validatedData = createPriceListSchema.parse(body)

    const priceList = await PriceListService.createPriceList(validatedData)

    return NextResponse.json({ priceList }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.issues },
        { status: 400 }
      )
    }

    console.error('[PRICE LISTS] Error:', error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}



