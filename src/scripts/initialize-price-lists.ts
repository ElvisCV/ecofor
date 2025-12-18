/**
 * Script para inicializar el sistema de listas de precios
 * 
 * Ejecutar después de migrar la base de datos:
 * npx tsx src/scripts/initialize-price-lists.ts
 */

import { PriceListService } from '../services/priceListService'

async function main() {
  console.log('Inicializando sistema de listas de precios...')

  try {
    // Inicializar precio mesón (lista por defecto)
    const defaultPriceList = await PriceListService.initializeDefaultPriceList()
    
    console.log('Precio mesón inicializado:')
    console.log(`   ID: ${defaultPriceList.id}`)
    console.log(`   Nombre: ${defaultPriceList.name}`)
    console.log(`   Tipo: ${defaultPriceList.type}`)

    console.log('\nSistema de listas de precios listo para usar!')
  } catch (error) {
    console.error('Error al inicializar:', error)
    process.exit(1)
  }
}

main()



