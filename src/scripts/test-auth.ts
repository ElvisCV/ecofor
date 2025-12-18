import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function testAuth() {
  const email = 'cliente.natural@test.com';
  const password = 'password123';

  try {
    console.log('Probando autenticación...\n');
    console.log(`Email: ${email}`);
    console.log(`Password: ${password}\n`);

    const normalizedEmail = email.toLowerCase().trim();
    console.log(`Email normalizado: ${normalizedEmail}\n`);

    console.log('1. Buscando usuario...');
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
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
      console.log('Usuario no encontrado');
      return;
    }

    console.log('Usuario encontrado:');
    console.log(`   ID: ${user.id}`);
    console.log(`   Email: ${user.email}`);
    console.log(`   Nombre: ${user.name}`);
    console.log(`   Validado: ${user.validated}`);
    console.log(`   Tipo: ${user.type}\n`);

    console.log('2. Verificando contraseña...');
    const isPasswordValid = await bcrypt.compare(password, user.password);
    console.log(`   Resultado: ${isPasswordValid ? 'VÁLIDA' : 'INVÁLIDA'}\n`);

    console.log('3. Verificando validación...');
    console.log(`   Usuario validado: ${user.validated ? 'Sí' : 'No'}\n`);

    if (isPasswordValid && user.validated) {
      console.log('AUTENTICACIÓN EXITOSA');
      console.log('   El usuario debería poder iniciar sesión\n');
    } else {
      console.log('AUTENTICACIÓN FALLIDA');
      if (!isPasswordValid) {
        console.log('   Razón: Contraseña inválida');
      }
      if (!user.validated) {
        console.log('   Razón: Usuario no validado');
      }
    }

  } catch (error: any) {
    console.error('Error:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

testAuth();

