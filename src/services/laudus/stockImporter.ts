/**
 * Servicio de Importación de Stock desde Laudus
 * 
 * Importa stock desde archivos Excel generados por Laudus ERP
 * 
 * NOTA: El formato exacto debe validarse con Óscar cuando se tenga acceso a Laudus.
 * Este formato está basado en los requerimientos: "código, nombre del producto y el stock"
 */

import * as XLSX from 'xlsx'
import { prisma } from '@/lib'
import type { LaudusStockFormat, ImportResult } from './types'
import fs from 'fs/promises'

export class LaudusStockImporter {
  /**
   * Importa stock desde un archivo Excel de Laudus
   * 
   * @param filePath - Ruta del archivo Excel
   * @param options - Opciones de importación
   * @returns Resultado de la importación
   */
  static async importStockFromExcel(
    filePath: string,
    options: {
      updateOnly?: boolean  // Solo actualizar productos existentes
      createMissing?: boolean  // Crear productos si no existen
    } = {}
  ): Promise<ImportResult> {
    const result: ImportResult = {
      success: false,
      imported: 0,
      errors: [],
      warnings: []
    }

    try {
      // Leer archivo Excel
      const fileBuffer = await fs.readFile(filePath)
      const workbook = XLSX.read(fileBuffer, { type: 'buffer' })

      // Obtener primera hoja (o buscar hoja específica)
      const sheetName = workbook.SheetNames[0]
      const worksheet = workbook.Sheets[sheetName]

      // Convertir a JSON
      const data = XLSX.utils.sheet_to_json(worksheet, { 
        header: 1,
        defval: null
      }) as any[]

      if (data.length < 2) {
        result.errors.push('El archivo Excel está vacío o no tiene datos')
        return result
      }

      // Detectar formato (puede variar según Laudus)
      // Opción 1: Primera fila son encabezados
      // Opción 2: Primera fila son datos
      const hasHeaders = this.detectHeaders(data[0])
      
      const stockData: LaudusStockFormat[] = []
      const startRow = hasHeaders ? 1 : 0

      for (let i = startRow; i < data.length; i++) {
        const row = data[i]
        
        if (!row || row.length === 0) continue

        try {
          const stockItem = this.parseStockRow(row, hasHeaders)
          if (stockItem) {
            stockData.push(stockItem)
          }
        } catch (error) {
          result.warnings.push(`Fila ${i + 1}: ${error instanceof Error ? error.message : 'Error desconocido'}`)
        }
      }

      if (stockData.length === 0) {
        result.errors.push('No se encontraron datos válidos en el archivo')
        return result
      }

      // Importar a base de datos
      let imported = 0
      for (const item of stockData) {
        try {
          const product = await prisma.product.findUnique({
            where: { sku: item.codigo }
          })

          if (!product) {
            if (options.createMissing) {
              // Crear producto básico (requiere más información)
              result.warnings.push(`Producto ${item.codigo} no existe. Se requiere crear manualmente.`)
              continue
            } else {
              result.warnings.push(`Producto ${item.codigo} no encontrado. Se omite.`)
              continue
            }
          }

          // Actualizar stock
          await prisma.product.update({
            where: { id: product.id },
            data: {
              stock: item.stock,
              // Actualizar precios si vienen en el Excel
              ...(item.precioBase && { basePrice: item.precioBase }),
              ...(item.precioMayoreo && { wholesalePrice: item.precioMayoreo })
            }
          })

          imported++
        } catch (error) {
          result.errors.push(`Error al actualizar producto ${item.codigo}: ${error instanceof Error ? error.message : 'Error desconocido'}`)
        }
      }

      result.success = true
      result.imported = imported

      return result
    } catch (error) {
      result.errors.push(`Error al leer archivo: ${error instanceof Error ? error.message : 'Error desconocido'}`)
      return result
    }
  }

  /**
   * Detecta si la primera fila contiene encabezados
   */
  private static detectHeaders(firstRow: any[]): boolean {
    if (!firstRow || firstRow.length === 0) return false

    const headerKeywords = ['codigo', 'código', 'sku', 'nombre', 'stock', 'precio', 'cantidad']
    const firstCell = String(firstRow[0] || '').toLowerCase()
    
    return headerKeywords.some(keyword => firstCell.includes(keyword))
  }

  /**
   * Parsea una fila del Excel a formato LaudusStockFormat
   * 
   * Formatos esperados:
   * 1. [codigo, stock] - Formato mínimo
   * 2. [codigo, nombre, stock] - Formato completo
   * 3. [codigo, nombre, stock, precioBase, precioMayoreo] - Con precios
   */
  private static parseStockRow(row: any[], hasHeaders: boolean): LaudusStockFormat | null {
    if (!row || row.length < 2) {
      throw new Error('Fila incompleta')
    }

    // Si tiene encabezados, mapear por posición o nombre
    // Por ahora, asumimos formato simple: [codigo, stock] o [codigo, nombre, stock]
    
    const codigo = String(row[0] || '').trim()
    const stock = Number(row[row.length - 1]) // Última columna es stock

    if (!codigo) {
      throw new Error('Código de producto vacío')
    }

    if (isNaN(stock) || stock < 0) {
      throw new Error(`Stock inválido: ${row[row.length - 1]}`)
    }

    const result: LaudusStockFormat = {
      codigo,
      stock
    }

    // Si hay más columnas, intentar extraer nombre y precios
    if (row.length >= 3) {
      const nombre = String(row[1] || '').trim()
      if (nombre) {
        result.nombre = nombre
      }
    }

    if (row.length >= 4) {
      const precioBase = Number(row[2])
      if (!isNaN(precioBase) && precioBase > 0) {
        result.precioBase = precioBase
      }
    }

    if (row.length >= 5) {
      const precioMayoreo = Number(row[3])
      if (!isNaN(precioMayoreo) && precioMayoreo > 0) {
        result.precioMayoreo = precioMayoreo
      }
    }

    return result
  }

  /**
   * Importa stock desde un buffer (útil para uploads)
   */
  static async importStockFromBuffer(
    buffer: Buffer,
    options: {
      updateOnly?: boolean
      createMissing?: boolean
    } = {}
  ): Promise<ImportResult> {
    // Guardar temporalmente y procesar
    const tempPath = `/tmp/stock_import_${Date.now()}.xlsx`
    
    try {
      await fs.writeFile(tempPath, buffer)
      const result = await this.importStockFromExcel(tempPath, options)
      await fs.unlink(tempPath).catch(() => {})
      return result
    } catch (error) {
      await fs.unlink(tempPath).catch(() => {})
      throw error
    }
  }
}



