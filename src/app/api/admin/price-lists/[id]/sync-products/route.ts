import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { PriceListService } from "@/services/priceListService"

interface RouteParams {
  params: Promise<{ id: string }>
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

    // Sincronizar todos los productos
    const result = await PriceListService.syncAllProductsToPriceList(priceListId)

    // Registrar actividad
    const { prisma } = await import('@/lib')
    await prisma.activityLog.create({
      data: {
        userId: session.user.id,
        action: 'price_list_sync_products',
        description: `Sincronización de productos: ${result.added} productos agregados a la lista`,
        metadata: {
          priceListId,
          total: result.total,
          existing: result.existing,
          added: result.added
        }
      }
    }).catch(() => {
      // Ignorar errores de log
    })

    return NextResponse.json({
      success: true,
      message: `Sincronización completada: ${result.added} productos agregados`,
      ...result
    })

  } catch (error: any) {
    if (error instanceof Error && error.name === 'NotFoundError') {
      return NextResponse.json(
        { error: error.message },
        { status: 404 }
      )
    }

    console.error('[SYNC PRODUCTS] Error:', error)
    return NextResponse.json(
      { error: error.message || "Error interno del servidor" },
      { status: 500 }
    )
  }
}

