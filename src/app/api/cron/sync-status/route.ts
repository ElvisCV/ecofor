import { NextRequest, NextResponse } from "next/server"
import { syncStatusJob } from "@/jobs/syncStatusJob"

/**
 * GET /api/cron/sync-status
 * 
 * Endpoint para ejecutar el job de sincronización de estados.
 * Puede ser llamado por:
 * - Vercel Cron Jobs
 * - Servicios externos de cron
 * - Llamadas manuales (con autenticación)
 * 
 * Para Vercel Cron, agregar en vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/sync-status",
 *     "schedule": "*/15 * * * *"  // Cada 15 minutos
 *   }]
 * }
 */

export async function GET(request: NextRequest) {
  try {
    // Verificar autenticación (opcional, puede ser pública si se usa secret)
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: 'No autorizado' },
        { status: 401 }
      )
    }

    // Ejecutar job
    const result = await syncStatusJob()

    return NextResponse.json({
      success: result.success,
      synced: result.synced,
      updated: result.updated,
      errors: result.errors,
      warnings: result.warnings,
      executionTime: result.executionTime
    })

  } catch (error: any) {
    console.error('Error en cron job de sincronización:', error)
    return NextResponse.json({
      success: false,
      error: error.message || 'Error al ejecutar job'
    }, { status: 500 })
  }
}

