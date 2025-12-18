/**
 * Servicio de Notificaciones
 * Maneja el envío de emails para diferentes eventos del sistema
 */

import nodemailer from 'nodemailer'
import { Order, OrderStatus, User } from '@prisma/client'
import { prisma } from '@/lib'

// Tipos para las plantillas
interface OrderConfirmationData {
  orderNumber: string
  customerName: string
  customerEmail: string
  orderDate: Date
  total: number
  items: Array<{
    name: string
    quantity: number
    price: number
    subtotal: number
  }>
  shippingMethod: string
  shippingAddress?: string
}

interface StatusUpdateData {
  orderNumber: string
  customerName: string
  customerEmail: string
  previousStatus: OrderStatus
  newStatus: OrderStatus
  statusLabel: string
  trackingNumber?: string
  estimatedDate?: Date
  reason?: string
  notes?: string
}

interface ValidationData {
  userName: string
  userEmail: string
  userType: string
  validated: boolean
}

/**
 * Configuración del transporter de nodemailer
 */
function createTransporter() {
  const host = process.env.EMAIL_SERVER_HOST
  const port = parseInt(process.env.EMAIL_SERVER_PORT || '587')
  const user = process.env.EMAIL_SERVER_USER
  const password = process.env.EMAIL_SERVER_PASSWORD
  const from = process.env.EMAIL_FROM || 'noreply@ecofor.cl'

  // Si no hay configuración de email, retornar null (modo desarrollo)
  if (!host || !user || !password) {
    console.warn('[NOTIFICATIONS] Email no configurado. Las notificaciones no se enviarán.')
    return null
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true para 465, false para otros puertos
    auth: {
      user,
      pass: password
    }
  })
}

/**
 * Obtiene el label en español para un estado de pedido
 */
function getStatusLabel(status: OrderStatus): string {
  const labels: Record<OrderStatus, string> = {
    RECIBIDO: 'Recibido',
    VALIDANDO: 'En Validación',
    APROBADO: 'Aprobado',
    PREPARANDO: 'En Preparación',
    LISTO: 'Listo para Despacho',
    EN_RUTA: 'En Ruta',
    ENTREGADO: 'Entregado',
    CANCELADO: 'Cancelado',
    RECHAZADO: 'Rechazado',
    EN_ESPERA: 'En Espera',
    COTIZACION: 'Cotización'
  }
  return labels[status] || status
}

/**
 * Plantilla HTML para confirmación de pedido
 */
function getOrderConfirmationTemplate(data: OrderConfirmationData): string {
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP',
      minimumFractionDigits: 0
    }).format(price)
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('es-CL', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Confirmación de Pedido - ECOFOR Market</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">ECOFOR Market</h1>
              <p style="color: #d1fae5; margin: 10px 0 0 0; font-size: 16px;">¡Pedido Confirmado!</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 30px;">
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Hola <strong>${data.customerName}</strong>,
              </p>
              
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Gracias por tu compra. Hemos recibido tu pedido y lo estamos procesando.
              </p>
              
              <!-- Order Details -->
              <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h2 style="color: #111827; font-size: 20px; margin: 0 0 15px 0; border-bottom: 2px solid #10b981; padding-bottom: 10px;">
                  Detalles del Pedido
                </h2>
                <table width="100%" cellpadding="8" cellspacing="0">
                  <tr>
                    <td style="color: #6b7280; font-size: 14px; padding: 8px 0;">Número de Pedido:</td>
                    <td style="color: #111827; font-size: 14px; font-weight: bold; text-align: right; padding: 8px 0;">
                      ${data.orderNumber}
                    </td>
                  </tr>
                  <tr>
                    <td style="color: #6b7280; font-size: 14px; padding: 8px 0;">Fecha:</td>
                    <td style="color: #111827; font-size: 14px; text-align: right; padding: 8px 0;">
                      ${formatDate(data.orderDate)}
                    </td>
                  </tr>
                  <tr>
                    <td style="color: #6b7280; font-size: 14px; padding: 8px 0;">Método de Envío:</td>
                    <td style="color: #111827; font-size: 14px; text-align: right; padding: 8px 0;">
                      ${data.shippingMethod}
                    </td>
                  </tr>
                  ${data.shippingAddress ? `
                  <tr>
                    <td style="color: #6b7280; font-size: 14px; padding: 8px 0;">Dirección:</td>
                    <td style="color: #111827; font-size: 14px; text-align: right; padding: 8px 0;">
                      ${data.shippingAddress}
                    </td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              
              <!-- Items -->
              <div style="margin: 20px 0;">
                <h3 style="color: #111827; font-size: 18px; margin: 0 0 15px 0;">Productos:</h3>
                <table width="100%" cellpadding="12" cellspacing="0" style="border-collapse: collapse;">
                  <thead>
                    <tr style="background-color: #f3f4f6;">
                      <th style="text-align: left; color: #374151; font-size: 14px; font-weight: bold; padding: 12px; border-bottom: 2px solid #e5e7eb;">Producto</th>
                      <th style="text-align: center; color: #374151; font-size: 14px; font-weight: bold; padding: 12px; border-bottom: 2px solid #e5e7eb;">Cantidad</th>
                      <th style="text-align: right; color: #374151; font-size: 14px; font-weight: bold; padding: 12px; border-bottom: 2px solid #e5e7eb;">Precio</th>
                      <th style="text-align: right; color: #374151; font-size: 14px; font-weight: bold; padding: 12px; border-bottom: 2px solid #e5e7eb;">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${data.items.map(item => `
                    <tr>
                      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; color: #111827; font-size: 14px;">${item.name}</td>
                      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: center; color: #111827; font-size: 14px;">${item.quantity}</td>
                      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #111827; font-size: 14px;">${formatPrice(item.price)}</td>
                      <td style="padding: 12px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #111827; font-size: 14px; font-weight: bold;">${formatPrice(item.subtotal)}</td>
                    </tr>
                    `).join('')}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colspan="3" style="padding: 12px; text-align: right; color: #111827; font-size: 16px; font-weight: bold; border-top: 2px solid #10b981;">Total:</td>
                      <td style="padding: 12px; text-align: right; color: #10b981; font-size: 18px; font-weight: bold; border-top: 2px solid #10b981;">${formatPrice(data.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              
              <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
                Te notificaremos cuando tu pedido cambie de estado. Puedes revisar el estado de tu pedido en cualquier momento desde tu cuenta.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 12px; margin: 0 0 10px 0;">
                Este es un email automático, por favor no respondas a este mensaje.
              </p>
              <p style="color: #6b7280; font-size: 12px; margin: 0;">
                © ${new Date().getFullYear()} ECOFOR Market. Todos los derechos reservados.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}

/**
 * Plantilla HTML para actualización de estado
 */
function getStatusUpdateTemplate(data: StatusUpdateData): string {
  const formatDate = (date?: Date) => {
    if (!date) return 'No disponible'
    return new Intl.DateTimeFormat('es-CL', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

  // Color según el estado
  const getStatusColor = (status: OrderStatus): string => {
    const colors: Record<OrderStatus, string> = {
      RECIBIDO: '#6b7280',
      VALIDANDO: '#f59e0b',
      APROBADO: '#3b82f6',
      PREPARANDO: '#8b5cf6',
      LISTO: '#10b981',
      EN_RUTA: '#06b6d4',
      ENTREGADO: '#10b981',
      CANCELADO: '#ef4444',
      RECHAZADO: '#ef4444',
      EN_ESPERA: '#f59e0b',
      COTIZACION: '#6b7280'
    }
    return colors[status] || '#6b7280'
  }

  const statusColor = getStatusColor(data.newStatus)

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Actualización de Pedido - ECOFOR Market</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, ${statusColor} 0%, ${statusColor}dd 100%); padding: 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">ECOFOR Market</h1>
              <p style="color: #ffffff; margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Actualización de Pedido</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 30px;">
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Hola <strong>${data.customerName}</strong>,
              </p>
              
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Tu pedido <strong>${data.orderNumber}</strong> ha cambiado de estado.
              </p>
              
              <!-- Status Badge -->
              <div style="background-color: ${statusColor}15; border-left: 4px solid ${statusColor}; padding: 20px; margin: 20px 0; border-radius: 4px;">
                <p style="color: ${statusColor}; font-size: 18px; font-weight: bold; margin: 0 0 5px 0;">
                  Estado Actual: ${data.statusLabel}
                </p>
                <p style="color: #6b7280; font-size: 14px; margin: 0;">
                  Anterior: ${getStatusLabel(data.previousStatus)}
                </p>
              </div>
              
              <!-- Additional Info -->
              ${data.trackingNumber || data.estimatedDate || data.reason || data.notes ? `
              <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #111827; font-size: 16px; margin: 0 0 15px 0;">Información Adicional:</h3>
                <table width="100%" cellpadding="8" cellspacing="0">
                  ${data.trackingNumber ? `
                  <tr>
                    <td style="color: #6b7280; font-size: 14px; padding: 8px 0;">Número de Seguimiento:</td>
                    <td style="color: #111827; font-size: 14px; font-weight: bold; text-align: right; padding: 8px 0;">
                      ${data.trackingNumber}
                    </td>
                  </tr>
                  ` : ''}
                  ${data.estimatedDate ? `
                  <tr>
                    <td style="color: #6b7280; font-size: 14px; padding: 8px 0;">Fecha Estimada:</td>
                    <td style="color: #111827; font-size: 14px; text-align: right; padding: 8px 0;">
                      ${formatDate(data.estimatedDate)}
                    </td>
                  </tr>
                  ` : ''}
                  ${data.reason ? `
                  <tr>
                    <td colspan="2" style="color: #6b7280; font-size: 14px; padding: 8px 0;">
                      <strong>Razón:</strong> ${data.reason}
                    </td>
                  </tr>
                  ` : ''}
                  ${data.notes ? `
                  <tr>
                    <td colspan="2" style="color: #6b7280; font-size: 14px; padding: 8px 0;">
                      <strong>Notas:</strong> ${data.notes}
                    </td>
                  </tr>
                  ` : ''}
                </table>
              </div>
              ` : ''}
              
              <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
                Puedes revisar el estado completo de tu pedido en cualquier momento desde tu cuenta.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 12px; margin: 0 0 10px 0;">
                Este es un email automático, por favor no respondas a este mensaje.
              </p>
              <p style="color: #6b7280; font-size: 12px; margin: 0;">
                © ${new Date().getFullYear()} ECOFOR Market. Todos los derechos reservados.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}

/**
 * Plantilla HTML para validación de usuario
 */
function getValidationTemplate(data: ValidationData): string {
  const statusText = data.validated ? 'Aprobada' : 'Rechazada'
  const statusColor = data.validated ? '#10b981' : '#ef4444'
  const message = data.validated
    ? 'Tu cuenta ha sido validada. Ahora puedes ver precios y realizar compras en nuestro catálogo.'
    : 'Tu solicitud de registro ha sido revisada. Por favor, contacta con nosotros si tienes alguna pregunta.'

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Validación de Cuenta - ECOFOR Market</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, ${statusColor} 0%}, ${statusColor}dd 100%); padding: 30px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">ECOFOR Market</h1>
              <p style="color: #ffffff; margin: 10px 0 0 0; font-size: 16px; opacity: 0.9;">Validación de Cuenta</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 30px;">
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Hola <strong>${data.userName}</strong>,
              </p>
              
              <div style="background-color: ${statusColor}15; border-left: 4px solid ${statusColor}; padding: 20px; margin: 20px 0; border-radius: 4px;">
                <p style="color: ${statusColor}; font-size: 18px; font-weight: bold; margin: 0 0 10px 0;">
                  Tu solicitud ha sido ${statusText}
                </p>
                <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 0;">
                  ${message}
                </p>
              </div>
              
              ${data.validated ? `
              <div style="background-color: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <p style="color: #111827; font-size: 14px; margin: 0 0 10px 0; font-weight: bold;">Tipo de cuenta:</p>
                <p style="color: #6b7280; font-size: 14px; margin: 0;">${data.userType === 'EMPRESA' ? 'Empresa' : 'Persona Natural'}</p>
              </div>
              
              <p style="color: #374151; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
                <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/catalogo" style="color: #10b981; text-decoration: none; font-weight: bold;">
                  Ver Catálogo →
                </a>
              </p>
              ` : ''}
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f9fafb; padding: 20px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 12px; margin: 0 0 10px 0;">
                Este es un email automático, por favor no respondas a este mensaje.
              </p>
              <p style="color: #6b7280; font-size: 12px; margin: 0;">
                © ${new Date().getFullYear()} ECOFOR Market. Todos los derechos reservados.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim()
}

/**
 * Servicio de Notificaciones
 */
export class NotificationService {
  /**
   * Envía email de confirmación de pedido
   */
  static async sendOrderConfirmation(orderId: string): Promise<boolean> {
    try {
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

      if (!order || !order.user) {
        console.error(`[NOTIFICATIONS] Pedido ${orderId} no encontrado o sin usuario`)
        return false
      }

      const transporter = createTransporter()
      if (!transporter) {
        console.warn(`[NOTIFICATIONS] Email no configurado. Simulando envío de confirmación para pedido ${order.orderNumber}`)
        return true // En desarrollo, retornar true para no bloquear el flujo
      }

      const emailData: OrderConfirmationData = {
        orderNumber: order.orderNumber,
        customerName: order.user.name,
        customerEmail: order.user.email,
        orderDate: order.createdAt,
        total: Number(order.total), // Convertir Decimal a number
        items: order.items.map(item => {
          const price = Number(item.unitPrice) // Convertir Decimal a number
          return {
            name: item.productName,
            quantity: item.quantity,
            price: price,
            subtotal: Number(item.subtotal) // Usar subtotal del item directamente
          }
        }),
        shippingMethod: order.shippingMethod,
        shippingAddress: order.shippingAddress || undefined
      }

      const html = getOrderConfirmationTemplate(emailData)

      await transporter.sendMail({
        from: process.env.EMAIL_FROM || 'noreply@ecofor.cl',
        to: order.user.email,
        subject: `Confirmación de Pedido #${order.orderNumber} - ECOFOR Market`,
        html
      })

      console.log(`[NOTIFICATIONS] Email de confirmación enviado a ${order.user.email} para pedido ${order.orderNumber}`)
      return true
    } catch (error) {
      console.error(`[NOTIFICATIONS] Error al enviar confirmación de pedido ${orderId}:`, error)
      return false
    }
  }

  /**
   * Envía email de actualización de estado de pedido
   */
  static async sendStatusUpdate(
    orderId: string,
    previousStatus: OrderStatus,
    newStatus: OrderStatus,
    reason?: string,
    notes?: string
  ): Promise<boolean> {
    try {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: {
          user: true
        }
      })

      if (!order || !order.user) {
        console.error(`[NOTIFICATIONS] Pedido ${orderId} no encontrado o sin usuario`)
        return false
      }

      const transporter = createTransporter()
      if (!transporter) {
        console.warn(`[NOTIFICATIONS] Email no configurado. Simulando envío de actualización para pedido ${order.orderNumber}`)
        return true
      }

      const emailData: StatusUpdateData = {
        orderNumber: order.orderNumber,
        customerName: order.user.name,
        customerEmail: order.user.email,
        previousStatus,
        newStatus,
        statusLabel: getStatusLabel(newStatus),
        trackingNumber: order.trackingNumber || undefined,
        estimatedDate: order.estimatedDate || undefined,
        reason: reason || undefined,
        notes: notes || undefined
      }

      const html = getStatusUpdateTemplate(emailData)

      await transporter.sendMail({
        from: process.env.EMAIL_FROM || 'noreply@ecofor.cl',
        to: order.user.email,
        subject: `Actualización de Pedido #${order.orderNumber} - ${getStatusLabel(newStatus)}`,
        html
      })

      console.log(`[NOTIFICATIONS] Email de actualización enviado a ${order.user.email} para pedido ${order.orderNumber}`)
      return true
    } catch (error) {
      console.error(`[NOTIFICATIONS] Error al enviar actualización de estado para pedido ${orderId}:`, error)
      return false
    }
  }

  /**
   * Envía email de validación de usuario
   */
  static async sendValidationEmail(userId: string, validated: boolean): Promise<boolean> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId }
      })

      if (!user) {
        console.error(`[NOTIFICATIONS] Usuario ${userId} no encontrado`)
        return false
      }

      const transporter = createTransporter()
      if (!transporter) {
        console.warn(`[NOTIFICATIONS] Email no configurado. Simulando envío de validación para usuario ${user.email}`)
        return true
      }

      const emailData: ValidationData = {
        userName: user.name,
        userEmail: user.email,
        userType: user.type,
        validated
      }

      const html = getValidationTemplate(emailData)

      await transporter.sendMail({
        from: process.env.EMAIL_FROM || 'noreply@ecofor.cl',
        to: user.email,
        subject: validated 
          ? 'Cuenta Validada - ECOFOR Market' 
          : 'Solicitud de Registro Revisada - ECOFOR Market',
        html
      })

      console.log(`[NOTIFICATIONS] Email de validación enviado a ${user.email}`)
      return true
    } catch (error) {
      console.error(`[NOTIFICATIONS] Error al enviar email de validación para usuario ${userId}:`, error)
      return false
    }
  }
}

