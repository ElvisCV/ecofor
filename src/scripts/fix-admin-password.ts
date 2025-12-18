import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function fixAdminPassword() {
  try {
    const newPassword = 'password123'
    const hashedPassword = await bcrypt.hash(newPassword, 10)

    console.log('Actualizando contraseña del usuario admin...')
    console.log(`   Nuevo hash: ${hashedPassword.substring(0, 30)}...`)

    const user = await prisma.user.update({
      where: { email: 'admin@ecofor.cl' },
      data: { password: hashedPassword },
      select: {
        id: true,
        email: true,
        name: true,
        validated: true,
        role: true
      }
    })

    console.log('\nContraseña actualizada correctamente')
    console.log('   Usuario:', JSON.stringify(user, null, 2))
    
    // Verificar que funciona
    const verifyUser = await prisma.user.findUnique({
      where: { email: 'admin@ecofor.cl' },
      select: { password: true }
    })

    if (verifyUser) {
      const isValid = await bcrypt.compare(newPassword, verifyUser.password)
      console.log(`\nVerificación: ${isValid ? 'La contraseña es correcta' : 'Error'}`)
    }

    console.log('\nAhora puedes intentar hacer login con:')
    console.log('   Email: admin@ecofor.cl')
    console.log('   Password: password123')
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

fixAdminPassword()


