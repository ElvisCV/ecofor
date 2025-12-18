/**
 * Job Nocturno: Importación de Stock desde Laudus
 * 
 * Ejecuta automáticamente la importación de stock desde el archivo Excel
 * generado por Laudus. Se ejecuta a última hora del día (23:00).
 * 
 * Uso:
 * - En desarrollo: Ejecutar manualmente o con node-cron
 * - En producción: Configurar con Vercel Cron o servicio externo
 */

import { getLaudusService } from '@/services/laudus'
import { prisma } from '@/lib'

interface JobResult {
  success: boolean
  imported: number
  errors: string[]
  warnings: string[]
  executionTime: Date
}

export async function importStockJob(): Promise<JobResult> {
  const startTime = new Date()
  const result: JobResult = {
    success: false,
    imported: 0,
    errors: [],
    warnings: [],
    executionTime: startTime
  }

  try {
    console.log('[JOB] Iniciando importación nocturna de stock desde Laudus...')

    // Obtener ruta del archivo desde variables de entorno
    const stockFilePath = process.env.LAUDUS_STOCK_FILE_PATH

    if (!stockFilePath) {
      result.errors.push('LAUDUS_STOCK_FILE_PATH no está configurado')
      console.error('[JOB] Error: LAUDUS_STOCK_FILE_PATH no configurado')
      return result
    }

    // Verificar que el archivo existe
    const fs = await import('fs/promises')
    try {
      await fs.access(stockFilePath)
    } catch {
      result.errors.push(`Archivo no encontrado: ${stockFilePath}`)
      console.error(`[JOB] Error: Archivo no encontrado: ${stockFilePath}`)
      return result
    }

    // Importar stock usando el servicio
    const laudusService = getLaudusService()
    const importResult = await laudusService.importStock(stockFilePath, {
      updateOnly: true, // Solo actualizar productos existentes
      createMissing: false // No crear productos nuevos automáticamente
    })

    result.success = importResult.success
    result.imported = importResult.imported
    result.errors = importResult.errors
    result.warnings = importResult.warnings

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
            action: 'laudus_stock_import',
            description: `Importación automática de stock: ${importResult.imported} productos actualizados`,
            metadata: {
              imported: importResult.imported,
              errors: importResult.errors.length,
              warnings: importResult.warnings.length,
              executionTime: startTime.toISOString()
            }
          }
        })
      }
    } catch (error) {
      console.error('[JOB] Error al registrar log:', error)
    }

    const duration = Date.now() - startTime.getTime()
    console.log(`[JOB] Importación completada en ${duration}ms: ${importResult.imported} productos`)

    return result

  } catch (error: any) {
    result.errors.push(`Error inesperado: ${error.message}`)
    console.error('[JOB] Error en importación de stock:', error)
    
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
            action: 'laudus_stock_import_error',
            description: `Error en importación automática de stock: ${error.message}`,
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
  importStockJob()
    .then(result => {
      console.log('Resultado:', result)
      process.exit(result.success ? 0 : 1)
    })
    .catch(error => {
      console.error('Error fatal:', error)
      process.exit(1)
    })
}

