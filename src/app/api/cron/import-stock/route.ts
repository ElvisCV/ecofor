import { NextRequest, NextResponse } from "next/server"
import { importStockJob } from "@/jobs/importStockJob"

/**
 * GET /api/cron/import-stock
 * 
 * Endpoint para ejecutar el job de importación de stock.
 * Puede ser llamado por:
 * - Vercel Cron Jobs
 * - Servicios externos de cron
 * - Llamadas manuales (con autenticación)
 * 
 * Para Vercel Cron, agregar en vercel.json:
 * {
 *   "crons": [{
 *     "path": "/api/cron/import-stock",
 *     "schedule": "0 23 * * *"  // 23:00 todos los días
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
    const result = await importStockJob()

    return NextResponse.json({
      success: result.success,
      imported: result.imported,
      errors: result.errors,
      warnings: result.warnings,
      executionTime: result.executionTime
    })

  } catch (error: any) {
    console.error('Error en cron job de importación de stock:', error)
    return NextResponse.json({
      success: false,
      error: error.message || 'Error al ejecutar job'
    }, { status: 500 })
  }
}

