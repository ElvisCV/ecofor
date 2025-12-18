import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function resetPassword() {
  const email = process.argv[2];
  const newPassword = process.argv[3] || 'password123';

  if (!email) {
    console.log('Uso: npx tsx src/scripts/reset-password.ts <email> [nueva_contraseña]');
    console.log('   Ejemplo: npx tsx src/scripts/reset-password.ts admin@ecofor.com password123');
    process.exit(1);
  }

  try {
    console.log(`Reseteando contraseña para: ${email}\n`);

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      console.log(`Usuario no encontrado: ${email}`);
      process.exit(1);
    }

    // Generar hash de la nueva contraseña
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);

    // Actualizar contraseña
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    console.log(`Contraseña actualizada exitosamente`);
    console.log(`   Email: ${email}`);
    console.log(`   Nueva contraseña: ${newPassword}`);
    console.log(`\nAhora puedes iniciar sesión con:`);
    console.log(`   Email: ${email}`);
    console.log(`   Contraseña: ${newPassword}`);

  } catch (error: any) {
    console.error('Error:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

resetPassword();

