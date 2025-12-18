/**
 * Job Periódico: Sincronización de Estados desde Laudus
 * 
 * Ejecuta periódicamente (cada 15-30 minutos) la sincronización de estados
 * de pedidos desde Laudus ERP.
 * 
 * Uso:
 * - En desarrollo: Ejecutar manualmente o con node-cron
 * - En producción: Configurar con Vercel Cron o servicio externo
 */

import { getLaudusService } from '@/services/laudus'
import { prisma } from '@/lib'

interface JobResult {
  success: boolean
  synced: number
  updated: number
  errors: string[]
  warnings: string[]
  executionTime: Date
}

export async function syncStatusJob(): Promise<JobResult> {
  const startTime = new Date()
  const result: JobResult = {
    success: false,
    synced: 0,
    updated: 0,
    errors: [],
    warnings: [],
    executionTime: startTime
  }

  try {
    console.log('[JOB] Iniciando sincronización de estados desde Laudus...')

    // Obtener servicio de Laudus
    const laudusService = getLaudusService()

    // Sincronizar estados
    const syncResult = await laudusService.syncStatus()

    result.success = syncResult.success
    result.synced = syncResult.synced || 0
    result.updated = syncResult.updated || 0
    result.errors = syncResult.errors || []
    result.warnings = syncResult.warnings || []

    // Registrar en log de actividad (usar admin o primer usuario)
    try {
      const adminUser = await prisma.user.findFirst({
        where: { role: 'ADMIN' },
        select: { id: true }
      })

      if (adminUser) {
        await prisma.activityLog.create({
          data: {
            userId: adminUser.id,
            action: 'laudus_status_sync',
            description: `Sincronización automática de estados: ${result.updated} pedidos actualizados`,
            metadata: {
              synced: result.synced,
              updated: result.updated,
              errors: result.errors.length,
              warnings: result.warnings.length,
              executionTime: startTime.toISOString()
            }
          }
        })
      }
    } catch (error) {
      console.error('[JOB] Error al registrar log:', error)
    }

    const duration = Date.now() - startTime.getTime()
    console.log(`[JOB] Sincronización completada en ${duration}ms: ${result.updated} pedidos actualizados`)

    return result

  } catch (error: any) {
    result.errors.push(`Error inesperado: ${error.message}`)
    console.error('[JOB] Error en sincronización de estados:', error)
    
    // Registrar error en log
    try {
      const adminUser = await prisma.user.findFirst({
        where: { role: 'ADMIN' },
        select: { id: true }
      })

      if (adminUser) {
        await prisma.activityLog.create({
          data: {
            userId: adminUser.id,
            action: 'laudus_status_sync_error',
            description: `Error en sincronización automática de estados: ${error.message}`,
            metadata: {
              error: error.message,
              stack: error.stack,
              executionTime: startTime.toISOString()
            }
          }
        })
      }
    } catch {
      // Ignorar errores de log
    }

    return result
  }
}

/**
 * Ejecutar job (para uso con node-cron o llamadas manuales)
 */
if (require.main === module) {
  syncStatusJob()
    .then(result => {
      console.log('Resultado:', result)
      process.exit(result.success ? 0 : 1)
    })
    .catch(error => {
      console.error('Error fatal:', error)
      process.exit(1)
    })
}

