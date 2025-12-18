import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import * as XLSX from 'xlsx'
import { prisma } from "@/lib"
import { PriceListService } from "@/services/priceListService"

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json(
        { error: "No se proporcionó ningún archivo" },
        { status: 400 }
      )
    }

    // Validar que es Excel
    const fileName = file.name.toLowerCase()
    if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
      return NextResponse.json(
        { error: "El archivo debe ser un Excel (.xlsx o .xls)" },
        { status: 400 }
      )
    }

    // Leer archivo
    const arrayBuffer = await file.arrayBuffer()
    const workbook = XLSX.read(arrayBuffer, { type: 'buffer' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[]

    if (data.length < 2) {
      return NextResponse.json(
        { error: "El archivo está vacío o no tiene datos" },
        { status: 400 }
      )
    }

    // Procesar datos
    let imported = 0
    const errors: string[] = []

    // Asumir primera fila son encabezados
    for (let i = 1; i < data.length; i++) {
      const row = data[i]
      
      if (!row || row.length < 3) {
        errors.push(`Fila ${i + 1}: Datos incompletos`)
        continue
      }

      try {
        const sku = String(row[0] || '').trim()
        const priceListId = String(row[1] || '').trim()
        const price = parseFloat(row[2])
        const minQuantity = row[3] ? parseInt(row[3]) : 1
        const maxQuantity = row[4] ? parseInt(row[4]) : null

        if (!sku || !priceListId || isNaN(price) || price <= 0) {
          errors.push(`Fila ${i + 1}: Datos inválidos`)
          continue
        }

        // Buscar producto por SKU
        const product = await prisma.product.findUnique({
          where: { sku }
        })

        if (!product) {
          errors.push(`Fila ${i + 1}: Producto con SKU "${sku}" no encontrado`)
          continue
        }

        // Verificar que la lista existe
        const priceList = await prisma.priceList.findUnique({
          where: { id: priceListId }
        })

        if (!priceList) {
          errors.push(`Fila ${i + 1}: Lista de precios "${priceListId}" no encontrada`)
          continue
        }

        // Agregar o actualizar precio
        await PriceListService.addProductPrice(priceListId, {
          productId: product.id,
          price,
          minQuantity,
          maxQuantity
        })

        imported++
      } catch (error: any) {
        errors.push(`Fila ${i + 1}: ${error.message || 'Error desconocido'}`)
      }
    }

    // Registrar actividad
    await prisma.activityLog.create({
      data: {
        userId: session.user.id,
        action: 'price_list_import',
        description: `Importación masiva de precios: ${imported} precios importados`,
        metadata: {
          fileName: file.name,
          fileSize: file.size,
          imported,
          errors: errors.length
        }
      }
    }).catch(() => {
      // Ignorar errores de log
    })

    return NextResponse.json({
      success: imported > 0,
      imported,
      errors: errors.slice(0, 20), // Limitar a 20 errores
      totalRows: data.length - 1
    })

  } catch (error: any) {
    console.error('[IMPORT PRICES] Error:', error)
    return NextResponse.json(
      { error: error.message || "Error al procesar el archivo" },
      { status: 500 }
    )
  }
}

