/**
 * Script para verificar y corregir usuario admin usando SQL directo
 * Ejecutar: npx tsx src/scripts/fix-admin-sql.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  try {
    console.log('Verificando usuario admin...\n')

    // Buscar usuario usando SQL directo (sin campos problemáticos)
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
      console.log('Usuario admin no encontrado')
      console.log('Creando usuario admin...\n')
      
      const hashedPassword = await bcrypt.hash('password123', 10)
      
      // Intentar crear con conexión directa (sin pooler)
      const databaseUrl = process.env.DATABASE_URL || ''
      
      // Si tiene pooler, intentar sin pooler
      if (databaseUrl.includes('-pooler')) {
        console.log('Usando conexión directa (sin pooler)...')
        const directUrl = databaseUrl.replace('-pooler', '')
        
        const directPrisma = new PrismaClient({
          datasources: {
            db: {
              url: directUrl
            }
          }
        })
        
        try {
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
          
          console.log('Usuario admin creado con conexión directa')
          await directPrisma.$disconnect()
        } catch (error: any) {
          console.error('Error con conexión directa:', error.message)
          console.log('\nSOLUCIÓN ALTERNATIVA:')
          console.log('   1. Ve a tu dashboard de Neon')
          console.log('   2. Obtén la URL de conexión DIRECTA (sin -pooler)')
          console.log('   3. Temporalmente cambia DATABASE_URL en .env.local')
          console.log('   4. Ejecuta este script nuevamente')
          throw error
        }
      } else {
        // Intentar con la URL actual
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
        
        console.log('Usuario admin creado')
      }
      
      // Verificar que se creó
      const newUsers = await prisma.$queryRawUnsafe<Array<{
        id: string
        email: string
        name: string
        validated: boolean
        role: string
      }>>(`
        SELECT id, email, name, validated, role 
        FROM users 
        WHERE email = $1
      `, 'admin@ecofor.com')
      
      if (newUsers.length > 0) {
        const admin = newUsers[0]
        console.log('\nUsuario admin creado correctamente:')
        console.log(`   Email: ${admin.email}`)
        console.log(`   Validado: ${admin.validated}`)
        console.log(`   Rol: ${admin.role}`)
        return
      }
    } else {
      const admin = users[0]
      console.log('Usuario encontrado:')
      console.log(`   Email: ${admin.email}`)
      console.log(`   Nombre: ${admin.name}`)
      console.log(`   Validado: ${admin.validated}`)
      console.log(`   Rol: ${admin.role}`)

      // Verificar contraseña
      const passwordValid = await bcrypt.compare('password123', admin.password)
      console.log(`   Contraseña correcta: ${passwordValid ? 'Sí' : 'No'}`)

      if (!admin.validated || admin.role !== 'ADMIN' || !passwordValid) {
        console.log('\nCorrigiendo usuario admin...')
        
        const hashedPassword = await bcrypt.hash('password123', 10)
        
        // Intentar actualizar con conexión directa si es necesario
        const databaseUrl = process.env.DATABASE_URL || ''
        
        if (databaseUrl.includes('-pooler')) {
          const directUrl = databaseUrl.replace('-pooler', '')
          const directPrisma = new PrismaClient({
            datasources: {
              db: {
                url: directUrl
              }
            }
          })
          
          try {
            await directPrisma.$executeRawUnsafe(`
              UPDATE users 
              SET 
                password = $1,
                validated = true,
                "validatedAt" = NOW(),
                role = 'ADMIN'::"Role",
                "updatedAt" = NOW()
              WHERE email = $2
            `, hashedPassword, 'admin@ecofor.com')
            
            console.log('Usuario admin corregido con conexión directa')
            await directPrisma.$disconnect()
          } catch (error: any) {
            console.error('Error:', error.message)
            throw error
          }
        } else {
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
          
          console.log('Usuario admin corregido')
        }
      } else {
        console.log('\nUsuario admin está correcto')
      }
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

    console.log('\nEstado final:')
    console.log(JSON.stringify(final[0], null, 2))
    console.log('\nCredenciales:')
    console.log('   Email: admin@ecofor.com')
    console.log('   Password: password123')
    console.log('\nIntenta iniciar sesión nuevamente')

  } catch (error: any) {
    console.error('\nError:', error.message)
    
    if (error.code === 'P2010' && error.meta?.message?.includes('read-only')) {
      console.log('\nSOLUCIÓN:')
      console.log('   1. Ve a tu dashboard de Neon: https://console.neon.tech')
      console.log('   2. Selecciona tu proyecto')
      console.log('   3. Ve a "Connection Details"')
      console.log('   4. Copia la URL de conexión DIRECTA (no la del pooler)')
      console.log('   5. Temporalmente cambia DATABASE_URL en .env.local')
      console.log('   6. Ejecuta este script nuevamente')
    }
    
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



