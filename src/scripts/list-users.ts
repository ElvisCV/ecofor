import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function listUsers() {
  try {
    console.log('Listando usuarios en la base de datos...\n');

    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        type: true,
        validated: true,
        password: false, // No mostrar contraseña
      },
      orderBy: {
        email: 'asc',
      },
    });

    if (users.length === 0) {
      console.log('No hay usuarios en la base de datos\n');
      console.log('Para crear un usuario, puedes:');
      console.log('   1. Usar el script de seed: npx tsx src/scripts/seed-dev-data.ts');
      console.log('   2. Crear uno manualmente en Prisma Studio: npx prisma studio');
      return;
    }

    console.log(`Se encontraron ${users.length} usuario(s):\n`);
    
    users.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email}`);
      console.log(`   Nombre: ${user.name || 'N/A'}`);
      console.log(`   Tipo: ${user.type}`);
      console.log(`   Validado: ${user.validated ? 'Sí' : 'No'}`);
      console.log(`   ID: ${user.id}`);
      console.log('');
    });

    // Mostrar información de login
    console.log('Para iniciar sesión:');
    console.log('   1. Ve a: http://localhost:3000/auth/login');
    console.log('   2. Usa el email y contraseña del usuario');
    console.log('   3. Si el usuario no está validado, puede que no pueda ver precios\n');

  } catch (error: any) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

listUsers();

