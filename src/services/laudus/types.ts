/**
 * Tipos e interfaces para la integración con Laudus ERP
 * 
 * NOTA: Estos tipos están basados en los requerimientos de las entrevistas.
 * Cuando se tenga acceso a Laudus, estos tipos pueden necesitar ajustes según
 * la estructura real de datos del sistema.
 */

/**
 * Formato de pedido para exportar a Laudus
 * Basado en requerimientos: "formato que pide para cargar un pedido"
 */
export interface LaudusOrderFormat {
  // Información del pedido
  numeroPedido?: string
  fecha?: string
  tipo?: 'COMPRA' | 'COTIZACION'
  
  // Información del cliente
  rutCliente?: string
  nombreCliente?: string
  emailCliente?: string
  telefonoCliente?: string
  direccionEnvio?: string
  ciudadEnvio?: string
  
  // Información de productos
  items: LaudusOrderItem[]
  
  // Totales
  subtotal?: number
  descuento?: number
  costoEnvio?: number
  total?: number
  
  // Método de envío
  metodoEnvio?: string
  notas?: string
}

/**
 * Item de pedido para Laudus
 */
export interface LaudusOrderItem {
  codigoProducto: string  // SKU del producto
  nombreProducto: string
  cantidad: number
  precioUnitario: number
  descuento?: number
  subtotal: number
  unidad?: string
}

/**
 * Formato de stock para importar desde Laudus
 * Basado en requerimientos: "código, nombre del producto y el stock"
 */
export interface LaudusStockFormat {
  codigo: string  // SKU del producto
  nombre?: string  // Opcional según formato
  stock: number
  precioBase?: number  // Opcional, si viene en el Excel
  precioMayoreo?: number  // Opcional
}

/**
 * Estado de pedido desde Laudus
 * Para sincronización bidireccional
 */
export interface LaudusOrderStatus {
  numeroPedido: string
  estado: string
  numeroFactura?: string
  fechaFacturacion?: Date
  fechaDespacho?: Date
  fechaEntrega?: Date
  numeroTracking?: string
  notas?: string
}

/**
 * Configuración de integración con Laudus
 */
export interface LaudusConfig {
  // Modo de integración
  mode: 'mock' | 'excel' | 'api' | 'database'
  
  // Configuración para modo Excel
  excelExportPath?: string
  excelImportPath?: string
  
  // Configuración para modo API (cuando esté disponible)
  apiUrl?: string
  apiKey?: string
  apiSecret?: string
  
  // Configuración para modo Database (si hay acceso directo)
  databaseUrl?: string
  
  // Configuración de sincronización
  syncInterval?: number  // en minutos
  autoSync?: boolean
}

/**
 * Resultado de exportación
 */
export interface ExportResult {
  success: boolean
  filePath?: string
  fileName?: string
  error?: string
  orderId: string
  orderNumber: string
}

/**
 * Resultado de importación
 */
export interface ImportResult {
  success: boolean
  imported: number
  errors: string[]
  warnings: string[]
}

/**
 * Resultado de sincronización
 */
export interface SyncResult {
  success: boolean
  ordersUpdated: number
  ordersCreated: number
  errors: string[]
}



