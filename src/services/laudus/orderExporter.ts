/**
 * Servicio de Exportación de Pedidos a Laudus
 * 
 * Exporta pedidos en formato Excel compatible con Laudus ERP
 * 
 * NOTA: El formato exacto debe validarse con Óscar cuando se tenga acceso a Laudus.
 * Este formato está basado en los requerimientos de las entrevistas.
 */

import * as XLSX from 'xlsx'
import { prisma } from '@/lib'
import { Order } from '@prisma/client'
import type { LaudusOrderFormat, LaudusOrderItem, ExportResult } from './types'
import path from 'path'
import fs from 'fs/promises'

export class LaudusOrderExporter {
  /**
   * Exporta un pedido a formato Excel compatible con Laudus
   * 
   * @param orderId - ID del pedido a exportar
   * @param outputPath - Ruta opcional donde guardar el archivo
   * @returns Resultado de la exportación
   */
  static async exportOrderToExcel(
    orderId: string,
    outputPath?: string
  ): Promise<ExportResult> {
    try {
      // Obtener pedido completo
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          user: true,
          items: {
            include: {
              product: true
            }
          }
        }
      })

      if (!order) {
        return {
          success: false,
          error: 'Pedido no encontrado',
          orderId,
          orderNumber: ''
        }
      }

      // Convertir a formato Laudus
      const laudusFormat = this.convertOrderToLaudusFormat(order)

      // Generar Excel
      const workbook = XLSX.utils.book_new()
      
      // Crear hoja de datos del pedido
      const orderData = [
        // Encabezados
        ['Número de Pedido', 'Fecha', 'Tipo', 'RUT Cliente', 'Nombre Cliente', 'Email', 'Teléfono', 'Dirección Envío', 'Ciudad', 'Método Envío', 'Subtotal', 'Descuento', 'Costo Envío', 'Total', 'Notas'],
        // Datos del pedido
        [
          laudusFormat.numeroPedido || order.orderNumber,
          laudusFormat.fecha || order.createdAt.toISOString().split('T')[0],
          laudusFormat.tipo || order.type,
          laudusFormat.rutCliente || order.user.rut || '',
          laudusFormat.nombreCliente || order.user.name,
          laudusFormat.emailCliente || order.user.email,
          laudusFormat.telefonoCliente || order.user.phone || '',
          laudusFormat.direccionEnvio || order.shippingAddress || '',
          order.shippingCity || '',
          laudusFormat.metodoEnvio || order.shippingMethod,
          laudusFormat.subtotal || Number(order.subtotal),
          laudusFormat.descuento || Number(order.discountAmount),
          laudusFormat.costoEnvio || Number(order.shippingCost),
          laudusFormat.total || Number(order.total),
          laudusFormat.notas || order.customerNotes || ''
        ]
      ]

      const orderSheet = XLSX.utils.aoa_to_sheet(orderData)
      XLSX.utils.book_append_sheet(workbook, orderSheet, 'Pedido')

      // Crear hoja de items
      const itemsData = [
        // Encabezados
        ['Código Producto', 'Nombre Producto', 'Cantidad', 'Precio Unitario', 'Descuento', 'Subtotal', 'Unidad'],
        // Items
        ...laudusFormat.items.map(item => [
          item.codigoProducto,
          item.nombreProducto,
          item.cantidad,
          item.precioUnitario,
          item.descuento || 0,
          item.subtotal,
          item.unidad || 'unidad'
        ])
      ]

      const itemsSheet = XLSX.utils.aoa_to_sheet(itemsData)
      XLSX.utils.book_append_sheet(workbook, itemsSheet, 'Items')

      // Generar nombre de archivo
      const fileName = `pedido_${order.orderNumber}_${new Date().toISOString().split('T')[0]}.xlsx`
      
      // Determinar ruta de salida
      const finalPath = outputPath || path.join(process.cwd(), 'exports', fileName)
      
      // Crear directorio si no existe
      const dir = path.dirname(finalPath)
      await fs.mkdir(dir, { recursive: true })

      // Escribir archivo
      XLSX.writeFile(workbook, finalPath)

      return {
        success: true,
        filePath: finalPath,
        fileName,
        orderId: order.id,
        orderNumber: order.orderNumber
      }
    } catch (error) {
      console.error('[LAUDUS EXPORT] Error al exportar pedido:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido',
        orderId,
        orderNumber: ''
      }
    }
  }

  /**
   * Exporta múltiples pedidos a un solo archivo Excel
   */
  static async exportMultipleOrdersToExcel(
    orderIds: string[],
    outputPath?: string
  ): Promise<ExportResult> {
    try {
      const orders = await prisma.order.findMany({
        where: { id: { in: orderIds } },
        include: {
          user: true,
          items: {
            include: {
              product: true
            }
          }
        }
      })

      if (orders.length === 0) {
        return {
          success: false,
          error: 'No se encontraron pedidos',
          orderId: '',
          orderNumber: ''
        }
      }

      const workbook = XLSX.utils.book_new()

      // Crear una hoja por pedido
      for (const order of orders) {
        const laudusFormat = this.convertOrderToLaudusFormat(order)
        
        const data = [
          ['Número de Pedido', 'Fecha', 'Tipo', 'RUT Cliente', 'Nombre Cliente', 'Email', 'Teléfono', 'Dirección Envío', 'Ciudad', 'Método Envío', 'Subtotal', 'Descuento', 'Costo Envío', 'Total', 'Notas'],
          [
            order.orderNumber,
            order.createdAt.toISOString().split('T')[0],
            order.type,
            order.user.rut || '',
            order.user.name,
            order.user.email,
            order.user.phone || '',
            order.shippingAddress || '',
            order.shippingCity || '',
            order.shippingMethod,
            Number(order.subtotal),
            Number(order.discountAmount),
            Number(order.shippingCost),
            Number(order.total),
            order.customerNotes || ''
          ],
          [], // Línea en blanco
          ['Items:'],
          ['Código Producto', 'Nombre Producto', 'Cantidad', 'Precio Unitario', 'Descuento', 'Subtotal', 'Unidad'],
          ...laudusFormat.items.map(item => [
            item.codigoProducto,
            item.nombreProducto,
            item.cantidad,
            item.precioUnitario,
            item.descuento || 0,
            item.subtotal,
            item.unidad || 'unidad'
          ])
        ]

        const sheet = XLSX.utils.aoa_to_sheet(data)
        XLSX.utils.book_append_sheet(workbook, sheet, `Pedido ${order.orderNumber}`)
      }

      const fileName = `pedidos_${new Date().toISOString().split('T')[0]}.xlsx`
      const finalPath = outputPath || path.join(process.cwd(), 'exports', fileName)
      
      const dir = path.dirname(finalPath)
      await fs.mkdir(dir, { recursive: true })

      XLSX.writeFile(workbook, finalPath)

      return {
        success: true,
        filePath: finalPath,
        fileName,
        orderId: orders[0].id,
        orderNumber: orders.map(o => o.orderNumber).join(', ')
      }
    } catch (error) {
      console.error('[LAUDUS EXPORT] Error al exportar múltiples pedidos:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Error desconocido',
        orderId: '',
        orderNumber: ''
      }
    }
  }

  /**
   * Convierte un pedido de la BD a formato Laudus
   */
  private static convertOrderToLaudusFormat(order: Order & {
    user: { name: string; email: string; rut: string | null; phone: string | null }
    items: Array<{
      productSku: string
      productName: string
      quantity: number
      unitPrice: any
      discount: any
      subtotal: any
      productUnit: string
    }>
  }): LaudusOrderFormat {
    return {
      numeroPedido: order.orderNumber,
      fecha: order.createdAt.toISOString().split('T')[0],
      tipo: order.type as 'COMPRA' | 'COTIZACION',
      rutCliente: order.user.rut || undefined,
      nombreCliente: order.user.name,
      emailCliente: order.user.email,
      telefonoCliente: order.user.phone || undefined,
      direccionEnvio: order.shippingAddress || undefined,
      ciudadEnvio: order.shippingCity || undefined,
      metodoEnvio: order.shippingMethod,
      subtotal: Number(order.subtotal),
      descuento: Number(order.discountAmount),
      costoEnvio: Number(order.shippingCost),
      total: Number(order.total),
      notas: order.customerNotes || undefined,
      items: order.items.map(item => ({
        codigoProducto: item.productSku,
        nombreProducto: item.productName,
        cantidad: item.quantity,
        precioUnitario: Number(item.unitPrice),
        descuento: Number(item.discount) || 0,
        subtotal: Number(item.subtotal),
        unidad: item.productUnit
      }))
    }
  }

  /**
   * Genera un buffer del Excel sin guardarlo en disco
   * Útil para descargas directas
   */
  static async exportOrderToBuffer(orderId: string): Promise<Buffer | null> {
    try {
      const result = await this.exportOrderToExcel(orderId)
      if (!result.success || !result.filePath) {
        return null
      }

      const buffer = await fs.readFile(result.filePath)
      
      // Limpiar archivo temporal
      await fs.unlink(result.filePath).catch(() => {})
      
      return buffer
    } catch (error) {
      console.error('[LAUDUS EXPORT] Error al generar buffer:', error)
      return null
    }
  }
}



