import { importStockJob } from '@/jobs/importStockJob';
import { syncStatusJob } from '@/jobs/syncStatusJob';

async function testLaudusJobs() {
  console.log('Probando jobs de Laudus...\n');

  console.log('Verificando configuración:\n');
  console.log(`   LAUDUS_STOCK_FILE_PATH: ${process.env.LAUDUS_STOCK_FILE_PATH || 'No configurado'}`);
  console.log(`   LAUDUS_MODE: ${process.env.LAUDUS_MODE || 'mock'}`);
  console.log(`   CRON_SECRET: ${process.env.CRON_SECRET ? 'Configurado' : 'No configurado'}\n`);

  console.log('Test 1: Job de Importación de Stock\n');
  try {
    const result = await importStockJob();
    
    console.log('   Resultado:');
    console.log(`   Éxito: ${result.success}`);
    console.log(`   Importados: ${result.imported}`);
    console.log(`   Advertencias: ${result.warnings.length}`);
    console.log(`   Errores: ${result.errors.length}\n`);

    if (result.errors.length > 0) {
      console.log('   Errores:');
      result.errors.forEach(err => console.log(`     - ${err}`));
      console.log('');
    }

    if (result.warnings.length > 0) {
      console.log('   Advertencias:');
      result.warnings.slice(0, 5).forEach(warn => console.log(`     - ${warn}`));
      if (result.warnings.length > 5) {
        console.log(`     ... y ${result.warnings.length - 5} más`);
      }
      console.log('');
    }

  } catch (error: any) {
    console.error('   Error:', error.message);
    console.log('');
  }

  console.log('Test 2: Job de Sincronización de Estados\n');
  try {
    const result = await syncStatusJob();
    
    console.log('   Resultado:');
    console.log(`   Éxito: ${result.success}`);
    console.log(`   Sincronizados: ${result.synced}`);
    console.log(`   Actualizados: ${result.updated}`);
    console.log(`   Advertencias: ${result.warnings.length}`);
    console.log(`   Errores: ${result.errors.length}\n`);

    if (result.errors.length > 0) {
      console.log('   Errores:');
      result.errors.forEach(err => console.log(`     - ${err}`));
      console.log('');
    }

    if (result.warnings.length > 0) {
      console.log('   Advertencias:');
      result.warnings.slice(0, 5).forEach(warn => console.log(`     - ${warn}`));
      if (result.warnings.length > 5) {
        console.log(`     ... y ${result.warnings.length - 5} más`);
      }
      console.log('');
    }

  } catch (error: any) {
    console.error('   Error:', error.message);
    console.log('');
  }

  console.log('Pruebas de jobs completadas\n');
  console.log('Nota: Los jobs están en modo mock. Para probar con datos reales,');
  console.log('   configura LAUDUS_STOCK_FILE_PATH y conecta con Laudus.\n');
}

testLaudusJobs();

