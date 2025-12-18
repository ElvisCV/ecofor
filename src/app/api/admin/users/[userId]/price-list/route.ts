/**
 * Endpoint para asignar lista de precios a usuario
 * 
 * POST /api/admin/users/[userId]/price-list
 */

import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { PriceListService } from "@/services/priceListService"
import { z } from "zod"

const assignPriceListSchema = z.object({
  priceListId: z.string().min(1, "ID de lista de precios requerido")
})

interface RouteParams {
  params: Promise<{ userId: string }>
}

export async function POST(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'VENDEDOR')) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const { userId } = await params
    const body = await request.json()
    const validatedData = assignPriceListSchema.parse(body)

    const user = await PriceListService.assignPriceListToUser(
      userId,
      validatedData.priceListId
    )

    return NextResponse.json({ user })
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

    console.error('[ASSIGN PRICE LIST] Error:', error)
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
  // PATCH es igual a POST (asignar/actualizar)
  return POST(request, { params })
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

    const { userId } = await params
    const { prisma } = await import('@/lib')

    // Remover asignación (poner priceListId en null)
    const user = await prisma.user.update({
      where: { id: userId },
      data: { priceListId: null }
    })

    return NextResponse.json({ user })
  } catch (error: any) {
    console.error('[REMOVE PRICE LIST] Error:', error)
    return NextResponse.json(
      { error: error.message || "Error interno del servidor" },
      { status: 500 }
    )
  }
}



