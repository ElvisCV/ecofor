/**
 * Servicio Principal de Integración con Laudus ERP
 * 
 * Coordina todas las operaciones de integración con Laudus:
 * - Exportación de pedidos
 * - Importación de stock
 * - Sincronización de estados
 * 
 * NOTA: Este servicio actúa como fachada principal para todas las
 * operaciones de integración con Laudus.
 */

import { LaudusOrderExporter } from './orderExporter'
import { LaudusStockImporter } from './stockImporter'
import { LaudusStatusSync } from './statusSync'
import type { LaudusConfig, ExportResult, ImportResult, SyncResult } from './types'

export class LaudusIntegrationService {
  private config: LaudusConfig
  private statusSync: LaudusStatusSync

  constructor(config?: Partial<LaudusConfig>) {
    // Configuración por defecto (modo mock para desarrollo)
    this.config = {
      mode: config?.mode || (process.env.LAUDUS_MODE as any) || 'mock',
      excelExportPath: config?.excelExportPath || process.env.LAUDUS_EXPORT_PATH,
      excelImportPath: config?.excelImportPath || process.env.LAUDUS_IMPORT_PATH,
      apiUrl: config?.apiUrl || process.env.LAUDUS_API_URL,
      apiKey: config?.apiKey || process.env.LAUDUS_API_KEY,
      apiSecret: config?.apiSecret || process.env.LAUDUS_API_SECRET,
      databaseUrl: config?.databaseUrl || process.env.LAUDUS_DATABASE_URL,
      syncInterval: config?.syncInterval || parseInt(process.env.LAUDUS_SYNC_INTERVAL || '60'),
      autoSync: config?.autoSync || process.env.LAUDUS_AUTO_SYNC === 'true'
    }

    this.statusSync = new LaudusStatusSync(this.config)
  }

  /**
   * Exporta un pedido a Excel para importar en Laudus
   */
  async exportOrder(orderId: string, outputPath?: string): Promise<ExportResult> {
    return LaudusOrderExporter.exportOrderToExcel(orderId, outputPath)
  }

  /**
   * Exporta múltiples pedidos a un solo archivo Excel
   */
  async exportMultipleOrders(orderIds: string[], outputPath?: string): Promise<ExportResult> {
    return LaudusOrderExporter.exportMultipleOrdersToExcel(orderIds, outputPath)
  }

  /**
   * Genera buffer de Excel para descarga directa
   */
  async exportOrderToBuffer(orderId: string): Promise<Buffer | null> {
    return LaudusOrderExporter.exportOrderToBuffer(orderId)
  }

  /**
   * Importa stock desde archivo Excel de Laudus
   */
  async importStock(
    filePath: string,
    options?: {
      updateOnly?: boolean
      createMissing?: boolean
    }
  ): Promise<ImportResult> {
    return LaudusStockImporter.importStockFromExcel(filePath, options || {})
  }

  /**
   * Importa stock desde buffer (útil para uploads)
   */
  async importStockFromBuffer(
    buffer: Buffer,
    options?: {
      updateOnly?: boolean
      createMissing?: boolean
    }
  ): Promise<ImportResult> {
    return LaudusStockImporter.importStockFromBuffer(buffer, options || {})
  }

  /**
   * Sincroniza estados desde Laudus
   */
  async syncStatus(): Promise<SyncResult> {
    return this.statusSync.syncStatusFromLaudus()
  }

  /**
   * Actualiza estado de un pedido específico desde Laudus
   */
  async updateOrderStatusFromLaudus(
    orderNumber: string,
    laudusStatus: any
  ): Promise<boolean> {
    return this.statusSync.updateOrderStatusFromLaudus(orderNumber, laudusStatus)
  }

  /**
   * Obtiene la configuración actual
   */
  getConfig(): LaudusConfig {
    return { ...this.config }
  }

  /**
   * Actualiza la configuración
   */
  updateConfig(newConfig: Partial<LaudusConfig>): void {
    this.config = { ...this.config, ...newConfig }
    this.statusSync = new LaudusStatusSync(this.config)
  }
}

// Instancia singleton para uso global
let laudusServiceInstance: LaudusIntegrationService | null = null

/**
 * Obtiene la instancia singleton del servicio de integración
 */
export function getLaudusService(): LaudusIntegrationService {
  if (!laudusServiceInstance) {
    laudusServiceInstance = new LaudusIntegrationService()
  }
  return laudusServiceInstance
}



