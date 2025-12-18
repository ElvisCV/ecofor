import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkMigrationStatus() {
  try {
    // Verificar si la migración está marcada
    const migration = await prisma.$queryRaw<Array<{
      id: string;
      migration_name: string;
      finished_at: Date | null;
      checksum: string;
    }>>`
      SELECT * FROM "_prisma_migrations" 
      WHERE "migration_name" = '20251217215518_add_price_lists_system'
    `;

    if (migration.length > 0) {
      console.log('Migración encontrada en _prisma_migrations:');
      console.log(JSON.stringify(migration[0], null, 2));
    } else {
      console.log('Migración NO está marcada en _prisma_migrations');
      console.log('\nPara marcarla, ejecuta este SQL en Neon SQL Editor:');
      console.log(`
INSERT INTO "_prisma_migrations" (
    "id",
    "checksum",
    "finished_at",
    "migration_name",
    "logs",
    "rolled_back_at",
    "started_at",
    "applied_steps_count"
) 
SELECT 
    gen_random_uuid()::text,
    'bdf80edcef5562243722d3f1d557e4b1b968e7128c22e6262d8a13cd981a42e1',
    NOW(),
    '20251217215518_add_price_lists_system',
    NULL,
    NULL,
    NOW(),
    1
WHERE NOT EXISTS (
    SELECT 1 FROM "_prisma_migrations" 
    WHERE "migration_name" = '20251217215518_add_price_lists_system'
);
      `);
    }

    // Verificar si las tablas existen
    const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name IN ('price_lists', 'product_prices')
    `;

    console.log('\nTablas del sistema de precios:');
    if (tables.length > 0) {
      tables.forEach(t => console.log(`  ${t.table_name}`));
    } else {
      console.log('  No se encontraron las tablas');
    }

    // Verificar campo priceListId en users
    const column = await prisma.$queryRaw<Array<{ column_name: string }>>`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'users' 
      AND column_name = 'priceListId'
    `;

    console.log('\nCampo priceListId en users:');
    if (column.length > 0) {
      console.log(`  ${column[0].column_name} existe`);
    } else {
      console.log('  priceListId no existe');
    }

  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkMigrationStatus();

