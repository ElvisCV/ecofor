/**
 * Script para validar usuario admin existente
 * Ejecutar: npx tsx src/scripts/validate-admin.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log(' Verificando usuario admin...\n')

    // Buscar usuario usando SQL directo
    const users = await prisma.$queryRawUnsafe<Array<{
      id: string
      email: string
      name: string
      validated: boolean
      role: string
      password: string
    }>>(`
      SELECT id, email, name, validated, role, password 
      FROM users 
      WHERE email = $1
    `, 'admin@ecofor.com')

    if (users.length === 0) {
      console.log(' Usuario admin no encontrado')
      console.log('   Creando usuario admin...')
      
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      // Crear usando SQL directo
      await prisma.$executeRawUnsafe(`
        INSERT INTO users (id, email, password, name, rut, phone, type, role, company, "businessType", validated, "validatedAt", "createdAt", "updatedAt", version)
        VALUES (
          gen_random_uuid()::text,
          $1,
          $2,
          $3,
          $4,
          $5,
          $6::"UserType",
          $7::"Role",
          $8,
          $9,
          $10,
          NOW(),
          NOW(),
          NOW(),
          1
        )
      `,
        'admin@ecofor.com',
        hashedPassword,
        'Administrador ECOFOR',
        '12345678-9',
        '+56912345678',
        'EMPRESA',
        'ADMIN',
        'ECOFOR Market',
        'Distribuidora',
        true
      )
      
      console.log(' Usuario admin creado')
      
      // Recargar usuario
      const newUsers = await prisma.$queryRawUnsafe<Array<{
        id: string
        email: string
        name: string
        validated: boolean
        role: string
        password: string
      }>>(`
        SELECT id, email, name, validated, role, password 
        FROM users 
        WHERE email = $1
      `, 'admin@ecofor.com')
      
      if (newUsers.length > 0) {
        const admin = newUsers[0]
        console.log('\n Usuario admin creado correctamente')
        console.log(`   Email: ${admin.email}`)
        console.log(`   Validado: ${admin.validated}`)
        console.log(`   Rol: ${admin.role}`)
        return
      }
    }

    const admin = users[0]
    console.log(' Usuario encontrado:')
    console.log(`   Email: ${admin.email}`)
    console.log(`   Nombre: ${admin.name}`)
    console.log(`   Validado: ${admin.validated}`)
    console.log(`   Rol: ${admin.role}`)

    // Verificar contraseña
    const passwordValid = await bcrypt.compare('password123', admin.password)
    console.log(`   Contraseña correcta: ${passwordValid ? '' : ''}`)

    if (!admin.validated || admin.role !== 'ADMIN' || !passwordValid) {
      console.log('\n Corrigiendo usuario admin...')
      
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      // Actualizar usando SQL directo (sin campos problemáticos)
      await prisma.$executeRawUnsafe(`
        UPDATE users 
        SET 
          password = $1,
          validated = true,
          "validatedAt" = NOW(),
          role = 'ADMIN'::"Role",
          "updatedAt" = NOW()
        WHERE email = $2
      `, hashedPassword, 'admin@ecofor.com')
      
      console.log(' Usuario admin corregido')
    } else {
      console.log('\n Usuario admin está correcto')
    }

    // Verificar resultado final
    const final = await prisma.$queryRawUnsafe<Array<{
      email: string
      validated: boolean
      role: string
    }>>(`
      SELECT email, validated, role 
      FROM users 
      WHERE email = $1
    `, 'admin@ecofor.com')

    console.log('\n Estado final:')
    console.log(JSON.stringify(final[0], null, 2))
    console.log('\n Credenciales:')
    console.log('   Email: admin@ecofor.com')
    console.log('   Password: password123')
    console.log('\n Intenta iniciar sesión nuevamente')

  } catch (error) {
    console.error(' Error:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })

