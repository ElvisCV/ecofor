import { ProductService } from "@/services"
import { ErrorHandler } from "@/lib"
import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { canViewPrices } from "@/lib/utils/priceVisibility"

interface RouteParams {
  params: Promise<{
    slug: string
  }>
}

export async function GET(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    // Obtener sesión del usuario para calcular precios (manejo seguro de errores JWT)
    let session = null
    try {
      session = await getServerSession(authOptions)
    } catch (error: any) {
      // Si hay error de decripción JWT, continuar sin sesión (precios para usuarios no autenticados)
      if (error?.name === 'JWEDecryptionFailed' || error?.message?.includes('decryption')) {
        session = null
      } else {
        throw error
      }
    }

    const { slug } = await params
    const userType = session?.user?.type
    
    // Verificar si el usuario puede ver precios
    const userCanViewPrices = canViewPrices(session)

    // Obtener producto por slug
    const product = await ProductService.getProductBySlug(slug)

    if (!product) {
      return NextResponse.json(
        { error: "Producto no encontrado" },
        { status: 404 }
      )
    }

    // Verificar que el producto esté activo
    if (!product.active) {
      return NextResponse.json(
        { error: "Producto no disponible" },
        { status: 404 }
      )
    }

    // Enriquecer producto con información de precios y promociones
    // Si el usuario no puede ver precios, ocultarlos
    let enrichedProduct
    
    if (!userCanViewPrices) {
      // Usuario no puede ver precios - ocultar información de precios
      enrichedProduct = {
        ...product,
        // Ocultar todos los campos de precio
        basePrice: null,
        wholesalePrice: null,
        finalPrice: null,
        originalPrice: null,
        isOnPromotion: false,
        priceDisplay: null,
        stockStatus: {
          inStock: product.stock > 0,
          lowStock: product.stock > 0 && product.stock <= (product.minStock || 5),
          outOfStock: product.stock === 0
        },
        userType: null,
        canViewPrices: false
      }
    } else {
      // Usuario puede ver precios - calcular normalmente
      const finalPrice = ProductService.getFinalPrice(product, userType)
      const isOnPromotion = ProductService.isOnPromotion(product)
      const originalPrice = ProductService.calculatePrice(product, userType)

      enrichedProduct = {
        ...product,
        finalPrice,
        originalPrice,
        isOnPromotion,
        priceDisplay: {
          final: finalPrice,
          original: isOnPromotion ? originalPrice : null,
          discount: isOnPromotion ? Math.round(((originalPrice - finalPrice) / originalPrice) * 100) : 0
        },
        stockStatus: {
          inStock: product.stock > 0,
          lowStock: product.stock > 0 && product.stock <= (product.minStock || 5),
          outOfStock: product.stock === 0
        },
        userType: userType || null,
        canViewPrices: true
      }
    }

    return NextResponse.json({
      product: enrichedProduct
    })

  } catch (error) {
    return ErrorHandler.handleError(error, "/api/catalog/products/[slug]")
  }
}


