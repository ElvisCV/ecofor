import { prisma } from "@/lib"
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '4')
    
    // Primero intentar obtener productos destacados
    let featuredProducts = await prisma.product.findMany({
      where: {
        featured: true,
        active: true,
        deletedAt: null
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            slug: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: limit
    })

    // Si no hay productos destacados, obtener productos con promociones activas
    if (featuredProducts.length === 0) {
      const now = new Date()
      featuredProducts = await prisma.product.findMany({
        where: {
          promotion: true,
          active: true,
          deletedAt: null,
          OR: [
            {
              promotionStart: null,
              promotionEnd: null
            },
            {
              AND: [
                {
                  OR: [
                    { promotionStart: null },
                    { promotionStart: { lte: now } }
                  ]
                },
                {
                  OR: [
                    { promotionEnd: null },
                    { promotionEnd: { gte: now } }
                  ]
                }
              ]
            }
          ]
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: limit
      })
    }

    // Si aún no hay productos, obtener los más recientes
    if (featuredProducts.length === 0) {
      featuredProducts = await prisma.product.findMany({
        where: {
          active: true,
          deletedAt: null
        },
        include: {
          category: {
            select: {
              id: true,
              name: true,
              slug: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: limit
      })
    }

    // Transformar los datos para la respuesta (convertir Decimal a number)
    const productsWithCategory = featuredProducts.map(product => ({
      id: product.id,
      name: product.name,
      slug: product.slug,
      shortDescription: product.shortDescription,
      sku: product.sku,
      basePrice: Number(product.basePrice),
      wholesalePrice: product.wholesalePrice ? Number(product.wholesalePrice) : null,
      brand: product.brand,
      unit: product.unit,
      mainImage: product.mainImage,
      promotion: product.promotion,
      promotionPrice: product.promotionPrice ? Number(product.promotionPrice) : null,
      promotionStart: product.promotionStart?.toISOString() || null,
      promotionEnd: product.promotionEnd?.toISOString() || null,
      category: {
        id: product.category.id,
        name: product.category.name,
        slug: product.category.slug
      }
    }))

    return NextResponse.json({
      products: productsWithCategory,
      count: productsWithCategory.length
    })

  } catch (error) {
    console.error("Error fetching featured products:", error)
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    )
  }
}
