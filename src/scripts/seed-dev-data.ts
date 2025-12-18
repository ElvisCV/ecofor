/**
 * Script completo para crear datos de prueba en la base de datos de desarrollo
 * 
 * Ejecutar:
 * npx tsx src/scripts/seed-dev-data.ts
 */

import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Iniciando creación de datos de prueba...\n')

  try {
    // ============================================
    // 1. CREAR CATEGORÍAS
    // ============================================
    console.log('📁 Creando categorías...')
    
    const categories = [
      {
        name: 'Papelería Institucional',
        slug: 'papeleria',
        description: 'Productos de oficina y papelería para empresas e instituciones',
        order: 1,
        active: true
      },
      {
        name: 'Productos Químicos',
        slug: 'quimicos',
        description: 'Productos químicos especializados para limpieza industrial',
        order: 2,
        active: true
      },
      {
        name: 'Artículos de Limpieza',
        slug: 'limpieza',
        description: 'Productos y herramientas para limpieza profesional',
        order: 3,
        active: true
      },
      {
        name: 'EPP Horeca',
        slug: 'epp-horeca',
        description: 'Elementos de protección personal para hoteles, restaurantes y cafeterías',
        order: 4,
        active: true
      }
    ]

    const createdCategories = []
    for (const catData of categories) {
      const existing = await prisma.category.findUnique({
        where: { slug: catData.slug }
      })
      
      if (existing) {
        console.log(`   Categoría ya existe: ${catData.name}`)
        createdCategories.push(existing)
      } else {
        const category = await prisma.category.create({ data: catData })
        console.log(`   Creada: ${category.name}`)
        createdCategories.push(category)
      }
    }

    const [papeleria, quimicos, limpieza, eppHoreca] = createdCategories
    console.log(`${createdCategories.length} categorías listas\n`)

    // ============================================
    // 2. CREAR USUARIOS
    // ============================================
    console.log('Creando usuarios...')

    const hashedPassword = await bcrypt.hash('password123', 10)

    // Eliminar campos que no existen en BD (isOnline, lastSeen)
    const users = [
      // Admin
      {
        email: 'admin@ecofor.com',
        password: hashedPassword,
        name: 'Administrador ECOFOR',
        rut: '12345678-9',
        phone: '+56912345678',
        type: 'EMPRESA' as const,
        role: 'ADMIN' as const,
        company: 'ECOFOR Market',
        businessType: 'Distribuidora',
        validated: true,
        validatedAt: new Date()
      } as any,
      // Vendedor
      {
        email: 'vendedor@ecofor.com',
        password: hashedPassword,
        name: 'Vendedor Test',
        rut: '98765432-1',
        phone: '+56987654321',
        type: 'EMPRESA' as const,
        role: 'VENDEDOR' as const,
        company: 'ECOFOR Market',
        validated: true,
        validatedAt: new Date()
      } as any,
      // Usuario Natural Validado
      {
        email: 'cliente.natural@test.com',
        password: hashedPassword,
        name: 'Juan Pérez',
        rut: '11111111-1',
        phone: '+56911111111',
        type: 'NATURAL' as const,
        role: 'USER' as const,
        validated: true,
        validatedAt: new Date()
      } as any,
      // Usuario Natural No Validado
      {
        email: 'cliente.nuevo@test.com',
        password: hashedPassword,
        name: 'María González',
        rut: '22222222-2',
        phone: '+56922222222',
        type: 'NATURAL' as const,
        role: 'USER' as const,
        validated: false
      } as any,
      // Empresa Validada
      {
        email: 'empresa@test.com',
        password: hashedPassword,
        name: 'Hotel Concepción',
        rut: '76543210-9',
        phone: '+56933333333',
        type: 'EMPRESA' as const,
        role: 'USER' as const,
        company: 'Hotel Concepción S.A.',
        businessType: 'Hotelería',
        billingAddress: 'Av. O\'Higgins 1234, Concepción',
        shippingAddress: 'Av. O\'Higgins 1234, Concepción',
        validated: true,
        validatedAt: new Date()
      } as any,
      // Empresa No Validada
      {
        email: 'empresa.nueva@test.com',
        password: hashedPassword,
        name: 'Restaurante Nuevo',
        rut: '33333333-3',
        phone: '+56944444444',
        type: 'EMPRESA' as const,
        role: 'USER' as const,
        company: 'Restaurante Nuevo Ltda.',
        businessType: 'Gastronomía',
        validated: false
      } as any
    ]

    const createdUsers = []
    for (const userData of users) {
      // Verificar si existe usando SQL directo
      const existing = await prisma.$queryRawUnsafe<Array<{ id: string }>>(`
        SELECT id FROM users WHERE email = $1
      `, userData.email)
      
      if (existing.length > 0) {
        console.log(`   Usuario ya existe: ${userData.email}`)
        createdUsers.push(existing[0] as any)
      } else {
        // Crear usando SQL directo para evitar problemas con campos faltantes
        await prisma.$executeRawUnsafe(`
          INSERT INTO users (id, email, password, name, rut, phone, type, role, company, "businessType", "billingAddress", "shippingAddress", validated, "validatedAt", "createdAt", "updatedAt", version)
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
            $12,
            $13,
            NOW(),
            NOW(),
            1
          )
        `, 
          userData.email,
          userData.password,
          userData.name,
          userData.rut || null,
          userData.phone || null,
          userData.type,
          userData.role,
          userData.company || null,
          userData.businessType || null,
          userData.billingAddress || null,
          userData.shippingAddress || null,
          userData.validated || false,
          userData.validatedAt || null
        )
        
        // Obtener usuario usando SQL directo
        const userResult = await prisma.$queryRawUnsafe<Array<{ id: string; email: string; name: string }>>(`
          SELECT id, email, name FROM users WHERE email = $1
        `, userData.email)
        
        console.log(`   Creado: ${userData.name} (${userData.email})`)
        if (userResult.length > 0) {
          createdUsers.push(userResult[0] as any)
        }
      }
    }

    const [admin, vendedor, clienteNatural, clienteNuevo, empresa, empresaNueva] = createdUsers
    console.log(`${createdUsers.length} usuarios creados\n`)

    // ============================================
    // 3. INICIALIZAR PRECIO MESÓN
    // ============================================
    console.log('Inicializando sistema de precios...')
    
    let defaultPriceList
    const existingPriceList = await prisma.priceList.findFirst({
      where: { isDefault: true, active: true, deletedAt: null }
    })

    if (existingPriceList) {
      console.log(`   Precio mesón ya existe: ${existingPriceList.name}`)
      defaultPriceList = existingPriceList
    } else {
      defaultPriceList = await prisma.priceList.create({
        data: {
          name: 'Precio Mesón',
          description: 'Lista de precios estándar para clientes generales',
          type: 'STANDARD',
          active: true,
          isDefault: true
        }
      })
      console.log(`   Precio mesón creado: ${defaultPriceList.name}`)
    }
    console.log('Sistema de precios listo\n')

    // ============================================
    // 4. CREAR PRODUCTOS
    // ============================================
    console.log('Creando productos...')

    const products = [
      // PAPELERÍA
      {
        name: 'Dispensador Evolution Higiénico Jumbo Blanco',
        slug: 'dispensador-evolution-higienico-jumbo-blanco',
        description: 'Dispensador Evolution de papel higiénico formato jumbo, color blanco, ideal para instalaciones comerciales y oficinas.',
        shortDescription: 'Dispensador de papel higiénico jumbo para baños institucionales',
        sku: 'DISP91509',
        categoryId: papeleria.id,
        basePrice: 28500,
        wholesalePrice: 24200,
        stock: 15,
        minStock: 3,
        maxStock: 50,
        brand: 'Evolution',
        unit: 'unidad',
        weight: 0.850,
        dimensions: '25cm x 15cm x 35cm',
        images: [],
        active: true,
        featured: true,
        tags: ['dispensador', 'papel higiénico', 'baño']
      },
      {
        name: 'Higiénico Elite PQ 4 X 500 MT',
        slug: 'higienico-elite-pq-4x500mt',
        description: 'Papel higiénico de alta calidad Elite, presentación 4 rollos por paquete de 500 metros cada uno.',
        shortDescription: 'Papel higiénico Elite paquete 4 rollos x 500 metros',
        sku: '52091',
        categoryId: papeleria.id,
        basePrice: 12800,
        wholesalePrice: 10900,
        stock: 45,
        minStock: 10,
        maxStock: 200,
        brand: 'Elite',
        unit: 'paquete',
        weight: 2.200,
        images: [],
        active: true,
        featured: false,
        promotion: true,
        promotionPrice: 11500,
        promotionStart: new Date('2025-01-01'),
        promotionEnd: new Date('2025-12-31'),
        tags: ['papel higiénico', 'elite', 'baño']
      },
      {
        name: 'Servilleta Restaurant Coctel 24 X 120',
        slug: 'servilleta-restaurant-coctel-24x120',
        description: 'Servilletas de papel para restaurant formato coctel, paquete de 24 unidades con 120 servilletas cada una.',
        shortDescription: 'Servilletas restaurant formato coctel 24x120 unidades',
        sku: 'HI55024',
        categoryId: papeleria.id,
        basePrice: 18500,
        wholesalePrice: 15700,
        stock: 32,
        minStock: 5,
        maxStock: 100,
        brand: 'Restaurant',
        unit: 'paquete',
        weight: 1.800,
        images: [],
        active: true,
        featured: false,
        tags: ['servilletas', 'restaurant', 'coctel']
      },
      // QUÍMICOS
      {
        name: 'Detergente Líquido Concentrado 5L',
        slug: 'detergente-liquido-concentrado-5l',
        description: 'Detergente líquido concentrado para limpieza industrial, presentación de 5 litros.',
        shortDescription: 'Detergente líquido concentrado 5 litros',
        sku: 'DET5000',
        categoryId: quimicos.id,
        basePrice: 12500,
        wholesalePrice: 10600,
        stock: 28,
        minStock: 5,
        maxStock: 100,
        brand: 'Industrial',
        unit: 'litro',
        weight: 5.200,
        images: [],
        active: true,
        featured: true,
        tags: ['detergente', 'limpieza', 'químico']
      },
      {
        name: 'Desinfectante Multiuso 4L',
        slug: 'desinfectante-multiuso-4l',
        description: 'Desinfectante multiuso para superficies, efectivo contra bacterias y virus.',
        shortDescription: 'Desinfectante multiuso 4 litros',
        sku: 'DES4000',
        categoryId: quimicos.id,
        basePrice: 9800,
        wholesalePrice: 8300,
        stock: 40,
        minStock: 10,
        maxStock: 150,
        brand: 'ProClean',
        unit: 'litro',
        weight: 4.100,
        images: [],
        active: true,
        featured: false,
        tags: ['desinfectante', 'multiuso', 'químico']
      },
      // LIMPIEZA
      {
        name: 'Escobillón Industrial con Mango',
        slug: 'escobillon-industrial-con-mango',
        description: 'Escobillón industrial con mango de acero inoxidable, ideal para limpieza de pisos.',
        shortDescription: 'Escobillón industrial con mango metálico',
        sku: 'ESC001',
        categoryId: limpieza.id,
        basePrice: 15200,
        wholesalePrice: 12900,
        stock: 20,
        minStock: 3,
        maxStock: 50,
        brand: 'Industrial',
        unit: 'unidad',
        weight: 1.500,
        images: [],
        active: true,
        featured: false,
        tags: ['escobillón', 'limpieza', 'industrial']
      },
      {
        name: 'Carro de Limpieza 3 Niveles',
        slug: 'carro-limpieza-3-niveles',
        description: 'Carro de limpieza profesional con 3 niveles, ruedas giratorias y porta cubos.',
        shortDescription: 'Carro de limpieza 3 niveles',
        sku: 'CAR003',
        categoryId: limpieza.id,
        basePrice: 45000,
        wholesalePrice: 38200,
        stock: 8,
        minStock: 2,
        maxStock: 20,
        brand: 'ProClean',
        unit: 'unidad',
        weight: 8.500,
        images: [],
        active: true,
        featured: true,
        tags: ['carro', 'limpieza', 'profesional']
      },
      // EPP HORECA
      {
        name: 'Gorro Chef Blanco Desechable',
        slug: 'gorro-chef-blanco-desechable',
        description: 'Gorro de chef blanco desechable, ideal para cocinas y restaurantes.',
        shortDescription: 'Gorro chef blanco desechable',
        sku: 'GOR001',
        categoryId: eppHoreca.id,
        basePrice: 2500,
        wholesalePrice: 2100,
        stock: 500,
        minStock: 100,
        maxStock: 2000,
        brand: 'Horeca',
        unit: 'unidad',
        weight: 0.010,
        images: [],
        active: true,
        featured: false,
        tags: ['gorro', 'chef', 'desechable', 'horeca']
      },
      {
        name: 'Delantal Chef Azul Reutilizable',
        slug: 'delantal-chef-azul-reutilizable',
        description: 'Delantal de chef azul reutilizable, resistente y fácil de lavar.',
        shortDescription: 'Delantal chef azul reutilizable',
        sku: 'DEL001',
        categoryId: eppHoreca.id,
        basePrice: 8500,
        wholesalePrice: 7200,
        stock: 35,
        minStock: 5,
        maxStock: 100,
        brand: 'Horeca',
        unit: 'unidad',
        weight: 0.300,
        images: [],
        active: true,
        featured: false,
        tags: ['delantal', 'chef', 'reutilizable', 'horeca']
      },
      {
        name: 'Mascarilla Quirúrgica Desechable x50',
        slug: 'mascarilla-quirurgica-desechable-x50',
        description: 'Mascarilla quirúrgica desechable, caja de 50 unidades.',
        shortDescription: 'Mascarilla quirúrgica desechable x50',
        sku: 'MAS050',
        categoryId: eppHoreca.id,
        basePrice: 12000,
        wholesalePrice: 10200,
        stock: 60,
        minStock: 10,
        maxStock: 200,
        brand: 'Horeca',
        unit: 'caja',
        weight: 0.200,
        images: [],
        active: true,
        featured: false,
        tags: ['mascarilla', 'quirúrgica', 'desechable', 'horeca']
      }
    ]

    const createdProducts = []
    for (const productData of products) {
      const existing = await prisma.product.findUnique({
        where: { slug: productData.slug }
      })
      
      if (existing) {
        console.log(`   Producto ya existe: ${productData.name}`)
        createdProducts.push(existing)
      } else {
        const product = await prisma.product.create({ data: productData })
        console.log(`   Creado: ${product.name} (${product.sku})`)
        createdProducts.push(product)
      }
    }
    console.log(`${createdProducts.length} productos creados\n`)

    // ============================================
    // 5. ASIGNAR PRECIOS A LISTA DE PRECIOS
    // ============================================
    console.log('💵 Asignando precios a lista de precios...')

    // Asignar algunos productos al precio mesón
    const productsToPrice = createdProducts.slice(0, 5) // Primeros 5 productos
    
    for (const product of productsToPrice) {
      const existingPrice = await prisma.productPrice.findFirst({
        where: {
          productId: product.id,
          priceListId: defaultPriceList.id,
          minQuantity: 1
        }
      })

      if (existingPrice) {
        console.log(`   Precio ya existe para: ${product.name}`)
      } else {
        await prisma.productPrice.create({
          data: {
            productId: product.id,
            priceListId: defaultPriceList.id,
            price: product.basePrice,
            minQuantity: 1,
            active: true
          }
        })
        console.log(`   Precio asignado: ${product.name} - $${product.basePrice}`)
      }
    }
    console.log('Precios asignados\n')

    // ============================================
    // RESUMEN
    // ============================================
    console.log('════════════════════════════════════════')
    console.log('DATOS DE PRUEBA CREADOS EXITOSAMENTE')
    console.log('════════════════════════════════════════\n')
    
    console.log('Resumen:')
    console.log(`   Categorías: ${createdCategories.length}`)
    console.log(`   Usuarios: ${createdUsers.length}`)
    console.log(`   Productos: ${createdProducts.length}`)
    console.log(`   Lista de precios: 1 (Precio Mesón)\n`)

    console.log('Credenciales de prueba:')
    console.log('   Admin:')
    console.log('     Email: admin@ecofor.com')
    console.log('     Password: password123')
    console.log('   Cliente Natural (Validado):')
    console.log('     Email: cliente.natural@test.com')
    console.log('     Password: password123')
    console.log('   Empresa (Validada):')
    console.log('     Email: empresa@test.com')
    console.log('     Password: password123\n')

    console.log('Base de datos lista para desarrollo!')

  } catch (error) {
    console.error('Error al crear datos de prueba:', error)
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

