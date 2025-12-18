import { NextRequest, NextResponse } from "next/server"
import { withAuth, AuthSession } from "@/lib/middleware/auth"
import { getLaudusService } from "@/services/laudus"
import { AuthorizationError } from "@/lib/errors"

/**
 * POST /api/admin/stock/import-from-laudus
 * 
 * Endpoint manual para importar stock desde un archivo Excel de Laudus.
 * Permite subir un archivo Excel y procesarlo inmediatamente.
 * 
 * Requiere: Rol ADMIN
 */

async function importStockHandler(request: NextRequest, session: AuthSession) {
  // Verificar que el usuario es admin
  if (session.user.role !== 'ADMIN') {
    throw new AuthorizationError('Solo los administradores pueden importar stock')
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json(
        { error: 'No se proporcionó ningún archivo' },
        { status: 400 }
      )
    }

    // Validar que es un archivo Excel
    const fileName = file.name.toLowerCase()
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
      return NextResponse.json(
        { error: 'El archivo debe ser un Excel (.xlsx o .xls)' },
        { status: 400 }
      )
    }

    // Convertir File a Buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    // Importar stock usando el servicio
    const laudusService = getLaudusService()
    const result = await laudusService.importStockFromBuffer(buffer, {
      updateOnly: true, // Solo actualizar productos existentes
      createMissing: false // No crear productos nuevos
    })

    // Registrar actividad
    const { prisma } = await import('@/lib')
    await prisma.activityLog.create({
      data: {
        userId: session.user.id,
        action: 'laudus_stock_import_manual',
        description: `Importación manual de stock: ${result.imported} productos actualizados`,
        metadata: {
          fileName: file.name,
          fileSize: file.size,
          imported: result.imported,
          errors: result.errors.length,
          warnings: result.warnings.length
        }
      }
    }).catch(error => {
      console.error('Error al registrar log:', error)
    })

    if (!result.success) {
      return NextResponse.json({
        success: false,
        error: 'Error al importar stock',
        details: result.errors,
        warnings: result.warnings,
        imported: result.imported
      }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      message: `Stock importado exitosamente: ${result.imported} productos actualizados`,
      imported: result.imported,
      warnings: result.warnings,
      errors: result.errors
    })

  } catch (error: any) {
    console.error('Error en importación manual de stock:', error)
    return NextResponse.json({
      success: false,
      error: error.message || 'Error al procesar el archivo'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const withMiddleware = withAuth(importStockHandler, { 
    requireValidated: true,
    requireRole: 'ADMIN'
  })
  return await withMiddleware(request)
}

