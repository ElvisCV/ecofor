import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verifyDirectly() {
  try {
    console.log('Verificando directamente en la base de datos...\n');

    // Verificar tablas directamente
    const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('price_lists', 'product_prices')
      ORDER BY table_name
    `;

    console.log('Tablas encontradas:');
    if (tables.length > 0) {
      tables.forEach(t => console.log(`  ${t.table_name}`));
    } else {
      console.log('  No se encontraron las tablas');
    }

    // Verificar campo priceListId
    const column = await prisma.$queryRaw<Array<{ column_name: string; data_type: string }>>`
      SELECT column_name, data_type
      FROM information_schema.columns 
      WHERE table_schema = 'public'
      AND table_name = 'users' 
      AND column_name = 'priceListId'
    `;

    console.log('\nCampo priceListId en users:');
    if (column.length > 0) {
      console.log(`  ${column[0].column_name} (tipo: ${column[0].data_type})`);
    } else {
      console.log('  priceListId no existe');
    }

    // Verificar enum
    const enumType = await prisma.$queryRaw<Array<{ typname: string }>>`
      SELECT typname 
      FROM pg_type 
      WHERE typname = 'PriceListType'
    `;

    console.log('\nEnum PriceListType:');
    if (enumType.length > 0) {
      console.log(`  ${enumType[0].typname} existe`);
    } else {
      console.log('  PriceListType no existe');
    }

    // Verificar migración marcada
    const migration = await prisma.$queryRaw<Array<{
      migration_name: string;
      finished_at: Date | null;
    }>>`
      SELECT "migration_name", "finished_at"
      FROM "_prisma_migrations" 
      WHERE "migration_name" = '20251217215518_add_price_lists_system'
    `;

    console.log('\nMigración marcada:');
    if (migration.length > 0) {
      console.log(`  ${migration[0].migration_name}`);
      console.log(`     Fecha: ${migration[0].finished_at}`);
    } else {
      console.log('  Migración NO está marcada');
    }

    // Intentar contar registros en price_lists
    try {
      const count = await prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT COUNT(*) as count FROM "price_lists"
      `;
      console.log(`\nRegistros en price_lists: ${count[0].count}`);
    } catch (error: any) {
      console.log(`\nError al contar registros: ${error.message}`);
    }

  } catch (error: any) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

verifyDirectly();

