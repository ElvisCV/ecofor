/**
 * Script para corregir el usuario admin
 * Ejecutar: npx tsx src/scripts/fix-admin-user.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

// Usar conexión directa (sin pooler) para escritura
const databaseUrl = process.env.DATABASE_URL || ''
// Cambiar de pooler a conexión directa
const directUrl = databaseUrl.replace('-pooler', '').replace('?sslmode=require&channel_binding=require', '?sslmode=require')

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: directUrl
    }
  }
})

async function main() {
  try {
    console.log(' Corrigiendo usuario admin...\n')

    // Buscar usuario admin
    const adminResult = await prisma.$queryRawUnsafe<Array<{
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

    if (adminResult.length === 0) {
      console.log(' Usuario admin no encontrado')
      console.log('   Creando usuario admin...')
      
      const hashedPassword = await bcrypt.hash('password123', 10)
      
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
          $11,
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
        true,
        new Date()
      )
      
      console.log(' Usuario admin creado')
    } else {
      const admin = adminResult[0]
      console.log(' Usuario admin encontrado:')
      console.log(`   Email: ${admin.email}`)
      console.log(`   Validado: ${admin.validated}`)
      console.log(`   Rol: ${admin.role}`)
      
      if (!admin.validated || admin.role !== 'ADMIN') {
        console.log('\n Corrigiendo validación y rol...')
        
        await prisma.$executeRawUnsafe(`
          UPDATE users 
          SET 
            validated = $1,
            "validatedAt" = $2,
            role = $3::"Role",
            "updatedAt" = NOW()
          WHERE email = $4
        `,
          true,
          new Date(),
          'ADMIN',
          'admin@ecofor.com'
        )
        
        console.log(' Usuario admin corregido')
      } else {
        // Verificar contraseña
        console.log('\n Verificando contraseña...')
        const testPassword = await bcrypt.compare('password123', admin.password)
        
        if (!testPassword) {
          console.log(' Actualizando contraseña...')
          const hashedPassword = await bcrypt.hash('password123', 10)
          
          await prisma.$executeRawUnsafe(`
            UPDATE users 
            SET password = $1, "updatedAt" = NOW()
            WHERE email = $2
          `, hashedPassword, 'admin@ecofor.com')
          
          console.log(' Contraseña actualizada')
        } else {
          console.log(' Contraseña correcta')
        }
      }
    }

    // Verificar resultado final
    const finalCheck = await prisma.$queryRawUnsafe<Array<{
      email: string
      validated: boolean
      role: string
    }>>(`
      SELECT email, validated, role 
      FROM users 
      WHERE email = $1
    `, 'admin@ecofor.com')

    console.log('\n Estado final del usuario admin:')
    console.log(JSON.stringify(finalCheck[0], null, 2))
    console.log('\n🔑 Credenciales:')
    console.log('   Email: admin@ecofor.com')
    console.log('   Password: password123')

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

