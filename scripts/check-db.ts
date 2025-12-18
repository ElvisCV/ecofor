/**
 * Script para verificar qué base de datos está activa
 * Uso: npx tsx scripts/check-db.ts
 */

import { prisma } from '../src/lib'

async function checkDatabase() {
  try {
    console.log('')
    console.log('════════════════════════════════════════')
    console.log('  Verificación de Base de Datos')
    console.log('════════════════════════════════════════')
    console.log('')

    // Obtener nombre de la base de datos
    const dbResult = await prisma.$queryRaw<Array<{ current_database: string }>>`
      SELECT current_database() as "current_database"
    `
    const dbName = dbResult[0]?.current_database || 'unknown'
    
    console.log(`📊 Base de datos activa: ${dbName}`)
    console.log('')

    // Contar registros
    const userCount = await prisma.user.count()
    const productCount = await prisma.product.count()
    const orderCount = await prisma.order.count()
    
    console.log(`👥 Usuarios: ${userCount}`)
    console.log(`📦 Productos: ${productCount}`)
    console.log(`🛒 Pedidos: ${orderCount}`)
    console.log('')

    // Verificar si tiene sistema de precios
    try {
      const priceListCount = await prisma.priceList.count()
      const productPriceCount = await prisma.productPrice.count()
      
      console.log(`💰 Listas de precios: ${priceListCount}`)
      console.log(`💵 Precios de productos: ${productPriceCount}`)
      
      if (priceListCount === 0) {
        console.log('')
        console.log('⚠️  Sistema de precios no inicializado')
        console.log('   Ejecuta: npx tsx src/scripts/initialize-price-lists.ts')
      } else {
        // Verificar si hay precio mesón
        const defaultList = await prisma.priceList.findFirst({
          where: { isDefault: true, active: true, deletedAt: null }
        })
        
        if (defaultList) {
          console.log('')
          console.log(`✅ Precio mesón encontrado: ${defaultList.name}`)
        } else {
          console.log('')
          console.log('⚠️  No hay precio mesón configurado')
        }
      }
    } catch (error: any) {
      if (error.code === 'P2021' || error.message?.includes('does not exist')) {
        console.log('')
        console.log('⚠️  Sistema de precios no está migrado aún')
        console.log('   Ejecuta: npx prisma migrate deploy')
      } else {
        throw error
      }
    }

    console.log('')
    console.log('════════════════════════════════════════')
    console.log('')

  } catch (error) {
    console.error('')
    console.error('❌ Error al verificar base de datos:', error)
    console.error('')
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

checkDatabase()



