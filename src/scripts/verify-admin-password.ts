import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function verifyPassword() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'admin@ecofor.cl' },
      select: {
        id: true,
        email: true,
        password: true
      }
    })

    if (!user) {
      console.log('Usuario no encontrado')
      return
    }

    const testPassword = 'password123'
    const isValid = await bcrypt.compare(testPassword, user.password)

    console.log('Verificación de contraseña:')
    console.log(`   Email: ${user.email}`)
    console.log(`   Password hash: ${user.password.substring(0, 20)}...`)
    console.log(`   Password de prueba: ${testPassword}`)
    console.log(`   ¿Es válida?: ${isValid ? 'SÍ' : 'NO'}`)

    if (!isValid) {
      console.log('\nPROBLEMA: La contraseña no coincide')
      console.log('\nSOLUCIÓN:')
      console.log('   Necesitas actualizar la contraseña del usuario admin')
      console.log('\n   Opción 1: Usar Prisma Studio')
      console.log('   1. npx prisma studio')
      console.log('   2. Ve a la tabla User')
      console.log('   3. Busca admin@ecofor.cl')
      console.log('   4. Genera un nuevo hash con: node -e "const bcrypt=require(\'bcryptjs\');bcrypt.hash(\'password123\',10).then(h=>console.log(h))"')
      console.log('   5. Reemplaza el password hash')
      console.log('\n   Opción 2: Ejecutar script de actualización')
    } else {
      console.log('\nLa contraseña es correcta')
      console.log('   El problema puede ser otro (NEXTAUTH_SECRET, etc.)')
    }
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

verifyPassword()


