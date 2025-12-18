import { withCSRFProtection, prisma } from "@/lib"
import { NextRequest, NextResponse } from "next/server"
import { withAdminAuth, AuthSession } from "@/lib/middleware/auth"
import { NotificationService } from "@/services/notificationService"








async function validateUserHandler(request: NextRequest, session: AuthSession) {
  try {
    const body = await request.json()
    const { userId, approved } = body

    if (!userId || typeof approved !== "boolean") {
      return NextResponse.json(
        { error: "Datos inválidos" },
        { status: 400 }
      )
    }

    if (approved) {
      // Aprobar usuario
      await prisma.user.update({
        where: { id: userId },
        data: {
          validated: true,
          validatedAt: new Date(),
          validatedBy: session.user.id
        }
      })

      // Enviar notificación de validación (en background)
      NotificationService.sendValidationEmail(userId, true).catch(error => {
        console.error('[NOTIFICATIONS] Error al enviar email de validación:', error)
      })

      return NextResponse.json({
        message: "Usuario aprobado exitosamente"
      })
    } else {
      // Obtener email antes de eliminar
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true }
      })

      // Rechazar usuario (eliminar de la base de datos)
      await prisma.user.delete({
        where: { id: userId }
      })

      // Nota: No enviamos email de rechazo si eliminamos el usuario
      // Si se quiere notificar, cambiar a soft delete o actualizar validated: false

      return NextResponse.json({
        message: "Usuario rechazado y eliminado"
      })
    }

  } catch (error) {
    console.error("Error validating user:", error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}

// Wrapper para mantener la firma correcta de Next.js 15
export async function POST(request: NextRequest, context: { params: Promise<{}> }) {
  const withAuthAndCSRF = withCSRFProtection(withAdminAuth(validateUserHandler), { requireAuth: true })
  return await withAuthAndCSRF(request)
}