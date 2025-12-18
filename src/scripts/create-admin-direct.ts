/**
 * Script para crear usuario admin usando Prisma normal
 * Ejecutar: npx tsx src/scripts/create-admin-direct.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log(' Creando usuario admin...\n')

    // Verificar si existe
    const existing = await prisma.$queryRawUnsafe<Array<{ id: string }>>(`
      SELECT id FROM users WHERE email = $1
    `, 'admin@ecofor.com')

    if (existing.length > 0) {
      console.log(' Usuario admin ya existe')
      console.log('   Actualizando validación y contraseña...')
      
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      // Actualizar usando Prisma normal (sin campos problemáticos)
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
      
      console.log(' Usuario admin actualizado')
    } else {
      console.log(' Creando nuevo usuario admin...')
      
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      // Crear usando Prisma normal
      await prisma.user.create({
        data: {
          email: 'admin@ecofor.com',
          password: hashedPassword,
          name: 'Administrador ECOFOR',
          rut: '12345678-9',
          phone: '+56912345678',
          type: 'EMPRESA',
          role: 'ADMIN',
          company: 'ECOFOR Market',
          businessType: 'Distribuidora',
          validated: true,
          validatedAt: new Date()
        }
      } as any) // Usar 'as any' para evitar problemas con campos faltantes
      
      console.log(' Usuario admin creado')
    }

    // Verificar resultado
    const check = await prisma.$queryRawUnsafe<Array<{
      email: string
      validated: boolean
      role: string
    }>>(`
      SELECT email, validated, role 
      FROM users 
      WHERE email = $1
    `, 'admin@ecofor.com')

    console.log('\n Estado final:')
    console.log(JSON.stringify(check[0], null, 2))
    console.log('\n🔑 Credenciales:')
    console.log('   Email: admin@ecofor.com')
    console.log('   Password: password123')

  } catch (error: any) {
    if (error.code === 'P2022' && error.meta?.column === 'isOnline') {
      // Si falla por campo faltante, usar SQL directo con conexión directa
      console.log('  Usando método alternativo...')
      
      const databaseUrl = process.env.DATABASE_URL || ''
      const directUrl = databaseUrl.replace('-pooler', '')
      
      const directPrisma = new PrismaClient({
        datasources: {
          db: {
            url: directUrl
          }
        }
      })
      
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      await directPrisma.$executeRawUnsafe(`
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
        ON CONFLICT (email) DO UPDATE SET
          password = $2,
          validated = $10,
          "validatedAt" = NOW(),
          role = $7::"Role",
          "updatedAt" = NOW()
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
      
      console.log(' Usuario admin creado/actualizado con método alternativo')
      await directPrisma.$disconnect()
    } else {
      throw error
    }
  } finally {
    await prisma.$disconnect()
  }
}

main()
  .catch((error) => {
    console.error(' Error:', error)
    process.exit(1)
  })



