import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib"

interface RouteParams {
  params: Promise<{ productId: string }>
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || (session.user.role !== 'ADMIN' && session.user.role !== 'VENDEDOR')) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 403 }
      )
    }

    const { productId } = await params
    const body = await request.json()
    const { featured } = body

    if (typeof featured !== 'boolean') {
      return NextResponse.json(
        { error: "El campo 'featured' debe ser un booleano" },
        { status: 400 }
      )
    }

    // Verificar que el producto existe
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true, featured: true }
    })

    if (!product) {
      return NextResponse.json(
        { error: "Producto no encontrado" },
        { status: 404 }
      )
    }

    // Actualizar el producto
    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: { featured },
      select: {
        id: true,
        name: true,
        featured: true
      }
    })

    // Registrar actividad
    await prisma.activityLog.create({
      data: {
        userId: session.user.id,
        action: 'product_featured_toggle',
        description: `${featured ? 'Destacó' : 'Quitó de destacados'} el producto: ${product.name}`,
        metadata: {
          productId: product.id,
          productName: product.name,
          featured: featured
        }
      }
    }).catch(() => {
      // Ignorar errores de log
    })

    return NextResponse.json({
      success: true,
      product: updatedProduct,
      message: `Producto ${featured ? 'destacado' : 'removido de destacados'} exitosamente`
    })

  } catch (error: any) {
    console.error('[PRODUCT FEATURED] Error:', error)
    return NextResponse.json(
      { error: error.message || "Error interno del servidor" },
      { status: 500 }
    )
  }
}

