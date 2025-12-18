/**
 * Endpoint para exportar pedidos a Excel (formato Laudus)
 * 
 * GET /api/admin/orders/export?orderId=xxx
 * GET /api/admin/orders/export?orderIds=xxx,yyy,zzz
 */

import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { getLaudusService } from "@/services/laudus"

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    // Solo admins y vendedores pueden exportar
    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'VENDEDOR')) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const orderId = searchParams.get('orderId')
    const orderIds = searchParams.get('orderIds')

    if (!orderId && !orderIds) {
      return NextResponse.json(
        { error: "Se requiere orderId o orderIds" },
        { status: 400 }
      )
    }

    const laudusService = getLaudusService()

    // Exportar pedido(s)
    let result
    if (orderId) {
      // Exportar un solo pedido
      result = await laudusService.exportOrderToBuffer(orderId)
      
      if (!result) {
        return NextResponse.json(
          { error: "Error al exportar pedido" },
          { status: 500 }
        )
      }

      // Obtener número de pedido para el nombre del archivo
      const { prisma } = await import('@/lib')
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        select: { orderNumber: true }
      })

      const fileName = `pedido_${order?.orderNumber || orderId}_${new Date().toISOString().split('T')[0]}.xlsx`

      return new NextResponse(result, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${fileName}"`
        }
      })
    } else {
      // Exportar múltiples pedidos
      const ids = orderIds!.split(',').map(id => id.trim())
      result = await laudusService.exportMultipleOrders(ids)
      
      if (!result.success) {
        return NextResponse.json(
          { error: result.error || "Error al exportar pedidos" },
          { status: 500 }
        )
      }

      // Leer archivo generado
      const fs = await import('fs/promises')
      const fileBuffer = await fs.readFile(result.filePath!)
      
      // Eliminar archivo temporal
      await fs.unlink(result.filePath!).catch(() => {})

      return new NextResponse(fileBuffer, {
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${result.fileName}"`
        }
      })
    }
  } catch (error) {
    console.error('[EXPORT ORDERS] Error:', error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}



