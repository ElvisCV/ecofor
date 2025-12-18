import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function checkPassword() {
  const email = process.argv[2] || 'admin@ecofor.com';
  const testPassword = process.argv[3] || 'password123';

  try {
    console.log(`Verificando contraseña para: ${email}\n`);

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: {
        id: true,
        email: true,
        name: true,
        password: true,
        validated: true,
        type: true,
      },
    });

    if (!user) {
      console.log(`Usuario no encontrado: ${email}`);
      return;
    }

    console.log(`Usuario encontrado:`);
    console.log(`   Nombre: ${user.name}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Tipo: ${user.type}`);
    console.log(`   Validado: ${user.validated ? 'Sí' : 'No'}`);
    console.log(`   Hash de contraseña: ${user.password.substring(0, 20)}...`);

    // Verificar contraseña
    const isValid = await bcrypt.compare(testPassword, user.password);
    
    console.log(`\nVerificación de contraseña:`);
    console.log(`   Contraseña probada: ${testPassword}`);
    console.log(`   Resultado: ${isValid ? 'VÁLIDA' : 'INVÁLIDA'}`);

    if (!isValid) {
      console.log(`\nPara resetear la contraseña, ejecuta:`);
      console.log(`   npx tsx src/scripts/reset-password.ts ${email} ${testPassword}`);
    }

    if (!user.validated) {
      console.log(`\nEl usuario NO está validado. No podrá iniciar sesión.`);
      console.log(`   Para validarlo, ejecuta:`);
      console.log(`   npx tsx src/scripts/validate-user.ts ${email}`);
    }

  } catch (error: any) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkPassword();

