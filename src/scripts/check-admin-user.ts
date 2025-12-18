import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkAdminUser() {
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'admin@ecofor.cl' },
      select: {
        id: true,
        email: true,
        name: true,
        validated: true,
        role: true,
        type: true
      }
    })

    if (!user) {
      console.log('Usuario admin@ecofor.cl NO existe en la base de datos')
      console.log('   Necesitas ejecutar el script de seed: npx tsx src/scripts/seed-dev-data.ts')
    } else {
      console.log('Usuario admin encontrado:')
      console.log(JSON.stringify(user, null, 2))
      
      if (!user.validated) {
        console.log('\nPROBLEMA: El usuario NO está validado')
        console.log('   Esto impide que pueda hacer login')
        console.log('\nSOLUCIÓN:')
        console.log('   1. Abre Prisma Studio: npx prisma studio')
        console.log('   2. Ve a la tabla "User"')
        console.log('   3. Busca el usuario admin@ecofor.cl')
        console.log('   4. Cambia "validated" de false a true')
        console.log('   5. Guarda los cambios')
      } else {
        console.log('\nEl usuario está validado correctamente')
      }
    }
  } catch (error) {
    console.error('Error:', error)
  } finally {
    await prisma.$disconnect()
  }
}

checkAdminUser()


