/**
 * Script para listar usuarios validados
 * Ejecutar: npx tsx src/scripts/list-validated-users.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log(' Buscando usuarios validados...\n')

    // Listar usuarios validados usando SQL directo
    const users = await prisma.$queryRawUnsafe<Array<{
      email: string
      name: string
      validated: boolean
      role: string
      type: string
    }>>(`
      SELECT email, name, validated, role, type 
      FROM users 
      WHERE validated = true
      ORDER BY role, email
    `)

    if (users.length === 0) {
      console.log(' No hay usuarios validados')
      console.log('\n SOLUCIÓN:')
      console.log('   1. Ve a la página de registro: http://localhost:3000/registro')
      console.log('   2. Crea un nuevo usuario')
      console.log('   3. Luego valídalo manualmente desde la base de datos')
    } else {
      console.log(` Encontrados ${users.length} usuario(s) validado(s):\n`)
      
      users.forEach((user, index) => {
        console.log(`${index + 1}. ${user.name}`)
        console.log(`   Email: ${user.email}`)
        console.log(`   Rol: ${user.role}`)
        console.log(`   Tipo: ${user.type}`)
        console.log(`   Validado: ${user.validated ? '' : ''}`)
        console.log('')
      })

      console.log(' Puedes usar cualquiera de estos usuarios para iniciar sesión')
      console.log('   Password: password123 (para los usuarios creados por seed)')
    }

    // También listar usuarios no validados
    const unvalidated = await prisma.$queryRawUnsafe<Array<{
      email: string
      name: string
      validated: boolean
      role: string
    }>>(`
      SELECT email, name, validated, role 
      FROM users 
      WHERE validated = false
      ORDER BY email
    `)

    if (unvalidated.length > 0) {
      console.log(`\n  ${unvalidated.length} usuario(s) no validado(s):`)
      unvalidated.forEach((user) => {
        console.log(`   - ${user.email} (${user.name})`)
      })
      console.log('\n Estos usuarios NO pueden iniciar sesión hasta ser validados')
    }

  } catch (error: any) {
    console.error(' Error:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })



