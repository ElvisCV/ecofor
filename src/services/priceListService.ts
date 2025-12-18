/**
 * Servicio de Listas de Precios
 * 
 * Maneja la creación, actualización y consulta de listas de precios
 * Incluye soporte para:
 * - Precio mesón (estándar)
 * - Precios mayoristas
 * - Precios personalizados por cliente
 * - Precios promocionales
 */

import { prisma } from '@/lib'
import { PriceListType, Prisma } from '@prisma/client'
import { NotFoundError, ValidationError } from '@/lib/errors'

export interface CreatePriceListData {
  name: string
  description?: string
  type: PriceListType
  isDefault?: boolean
}

export interface UpdatePriceListData {
  name?: string
  description?: string
  type?: PriceListType
  active?: boolean
  isDefault?: boolean
}

export interface CreateProductPriceData {
  productId: string
  price: number
  minQuantity?: number
  maxQuantity?: number
}

export interface UpdateProductPriceData {
  price?: number
  minQuantity?: number
  maxQuantity?: number
  active?: boolean
}

export class PriceListService {
  /**
   * Obtiene la lista de precios por defecto (precio mesón)
   */
  static async getDefaultPriceList() {
    const priceList = await prisma.priceList.findFirst({
      where: {
        isDefault: true,
        active: true,
        deletedAt: null
      },
      include: {
        productPrices: {
          where: {
            active: true,
            deletedAt: null
          },
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true
              }
            }
          }
        }
      }
    })

    return priceList
  }

  /**
   * Crea una nueva lista de precios
   */
  static async createPriceList(data: CreatePriceListData) {
    // Si se marca como default, desmarcar otras
    if (data.isDefault) {
      await prisma.priceList.updateMany({
        where: {
          isDefault: true,
          deletedAt: null
        },
        data: {
          isDefault: false
        }
      })
    }

    const priceList = await prisma.priceList.create({
      data: {
        name: data.name,
        description: data.description,
        type: data.type,
        isDefault: data.isDefault || false
      }
    })

    return priceList
  }

  /**
   * Obtiene todas las listas de precios activas
   */
  static async getAllPriceLists(filters?: {
    type?: PriceListType
    active?: boolean
  }) {
    const where: Prisma.PriceListWhereInput = {
      deletedAt: null,
      ...(filters?.type && { type: filters.type }),
      ...(filters?.active !== undefined && { active: filters.active })
    }

    const priceLists = await prisma.priceList.findMany({
      where,
      include: {
        _count: {
          select: {
            productPrices: {
              where: {
                active: true,
                deletedAt: null
              }
            },
            users: {
              where: {
                deletedAt: null
              }
            }
          }
        }
      },
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'desc' }
      ]
    })

    return priceLists
  }

  /**
   * Obtiene una lista de precios por ID
   */
  static async getPriceListById(id: string) {
    const priceList = await prisma.priceList.findUnique({
      where: { id },
      include: {
        productPrices: {
          where: {
            deletedAt: null
          },
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true,
                basePrice: true,
                wholesalePrice: true
              }
            }
          },
          orderBy: [
            { minQuantity: 'asc' }
          ]
        },
        users: {
          where: {
            deletedAt: null
          },
          select: {
            id: true,
            name: true,
            email: true,
            type: true
          }
        },
        _count: {
          select: {
            productPrices: true,
            users: true
          }
        }
      }
    })

    if (!priceList) {
      throw new NotFoundError('Lista de precios')
    }

    return priceList
  }

  /**
   * Actualiza una lista de precios
   */
  static async updatePriceList(id: string, data: UpdatePriceListData) {
    // Si se marca como default, desmarcar otras
    if (data.isDefault) {
      await prisma.priceList.updateMany({
        where: {
          id: { not: id },
          isDefault: true,
          deletedAt: null
        },
        data: {
          isDefault: false
        }
      })
    }

    const priceList = await prisma.priceList.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.type && { type: data.type }),
        ...(data.active !== undefined && { active: data.active }),
        ...(data.isDefault !== undefined && { isDefault: data.isDefault })
      }
    })

    return priceList
  }

  /**
   * Elimina (soft delete) una lista de precios
   */
  static async deletePriceList(id: string) {
    const priceList = await prisma.priceList.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        active: false
      }
    })

    return priceList
  }

  /**
   * Agrega o actualiza precio de un producto en una lista
   */
  static async addProductPrice(
    priceListId: string,
    data: CreateProductPriceData
  ) {
    // Verificar que la lista existe
    const priceList = await prisma.priceList.findUnique({
      where: { id: priceListId }
    })

    if (!priceList) {
      throw new NotFoundError('Lista de precios')
    }

    // Verificar que el producto existe
    const product = await prisma.product.findUnique({
      where: { id: data.productId }
    })

    if (!product) {
      throw new NotFoundError('Producto')
    }

    // Crear o actualizar precio
    // minQuantity siempre debe tener un valor (default 1)
    const minQty = data.minQuantity && data.minQuantity > 0 ? data.minQuantity : 1
    
    const productPrice = await prisma.productPrice.upsert({
      where: {
        productId_priceListId_minQuantity: {
          productId: data.productId,
          priceListId: priceListId,
          minQuantity: minQty
        }
      },
      create: {
        productId: data.productId,
        priceListId: priceListId,
        price: data.price,
        minQuantity: minQty,
        maxQuantity: data.maxQuantity
      },
      update: {
        price: data.price,
        maxQuantity: data.maxQuantity,
        active: true,
        deletedAt: null
      }
    })

    return productPrice
  }

  /**
   * Actualiza precio de un producto en una lista
   */
  static async updateProductPrice(
    priceId: string,
    data: UpdateProductPriceData
  ) {
    const productPrice = await prisma.productPrice.update({
      where: { id: priceId },
      data: {
        ...(data.price !== undefined && { price: data.price }),
        ...(data.minQuantity !== undefined && { minQuantity: data.minQuantity }),
        ...(data.maxQuantity !== undefined && { maxQuantity: data.maxQuantity }),
        ...(data.active !== undefined && { active: data.active })
      }
    })

    return productPrice
  }

  /**
   * Elimina precio de un producto en una lista
   */
  static async deleteProductPrice(priceId: string) {
    const productPrice = await prisma.productPrice.update({
      where: { id: priceId },
      data: {
        deletedAt: new Date(),
        active: false
      }
    })

    return productPrice
  }

  /**
   * Obtiene todos los productos de una lista de precios
   */
  static async getProductsInPriceList(priceListId: string) {
    // Verificar que la lista existe
    const priceList = await prisma.priceList.findUnique({
      where: { id: priceListId }
    })

    if (!priceList) {
      throw new NotFoundError('Lista de precios')
    }

    // Obtener productos con sus precios
    const productPrices = await prisma.productPrice.findMany({
      where: {
        priceListId: priceListId,
        deletedAt: null
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    return productPrices
  }

  /**
   * Sincroniza todos los productos del sistema con una lista de precios
   * Agrega productos que no tienen precio en la lista usando su precio base
   */
  static async syncAllProductsToPriceList(priceListId: string) {
    // Verificar que la lista existe
    const priceList = await prisma.priceList.findUnique({
      where: { id: priceListId }
    })

    if (!priceList) {
      throw new NotFoundError('Lista de precios')
    }

    // Obtener todos los productos activos
    const allProducts = await prisma.product.findMany({
      where: {
        active: true,
        deletedAt: null
      },
      select: {
        id: true,
        basePrice: true,
        wholesalePrice: true
      }
    })

    // Obtener productos que ya tienen precio en esta lista
    const existingPrices = await prisma.productPrice.findMany({
      where: {
        priceListId: priceListId,
        deletedAt: null,
        minQuantity: 1
      },
      select: {
        productId: true
      }
    })

    const existingProductIds = new Set(existingPrices.map(ep => ep.productId))

    // Agregar productos que no tienen precio
    let added = 0
    for (const product of allProducts) {
      if (!existingProductIds.has(product.id)) {
        // Usar precio base o wholesale según el tipo de lista
        const price = priceList.type === 'WHOLESALE' && product.wholesalePrice
          ? Number(product.wholesalePrice)
          : Number(product.basePrice)

        await prisma.productPrice.create({
          data: {
            productId: product.id,
            priceListId: priceListId,
            price: price,
            minQuantity: 1,
            active: true
          }
        })
        added++
      }
    }

    return {
      total: allProducts.length,
      existing: existingProductIds.size,
      added
    }
  }

  /**
   * Asigna una lista de precios a un usuario
   */
  static async assignPriceListToUser(userId: string, priceListId: string) {
    // Verificar que ambos existen
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    if (!user) {
      throw new NotFoundError('Usuario')
    }

    const priceList = await prisma.priceList.findUnique({
      where: { id: priceListId }
    })

    if (!priceList) {
      throw new NotFoundError('Lista de precios')
    }

    // Actualizar usuario
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        priceListId: priceListId
      }
    })

    return updatedUser
  }

  /**
   * Obtiene la lista de precios asignada a un usuario
   */
  static async getUserPriceList(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        priceList: {
          include: {
            productPrices: {
              where: {
                active: true,
                deletedAt: null
              },
              include: {
                product: {
                  select: {
                    id: true,
                    sku: true,
                    name: true
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!user) {
      throw new NotFoundError('Usuario')
    }

    return user.priceList
  }

  /**
   * Obtiene el precio de un producto según la lista del usuario
   * Si el usuario no tiene lista asignada, usa precio mesón
   */
  static async getProductPriceForUser(
    productId: string,
    userId: string,
    quantity: number = 1
  ): Promise<number | null> {
    // Obtener usuario con su lista de precios
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        priceList: {
          include: {
            productPrices: {
              where: {
                productId: productId,
                active: true,
                deletedAt: null,
                minQuantity: { lte: quantity },
                OR: [
                  { maxQuantity: null },
                  { maxQuantity: { gte: quantity } }
                ]
              },
              orderBy: {
                minQuantity: 'desc'  // Precio más específico primero
              },
              take: 1
            }
          }
        }
      }
    })

    if (!user) {
      return null
    }

    // Si el usuario tiene lista asignada y hay precio específico
    if (user.priceList && user.priceList.productPrices.length > 0) {
      return Number(user.priceList.productPrices[0].price)
    }

    // Si no, buscar en precio mesón (default)
    const defaultPriceList = await prisma.priceList.findFirst({
      where: {
        isDefault: true,
        active: true,
        deletedAt: null
      },
      include: {
        productPrices: {
          where: {
            productId: productId,
            active: true,
            deletedAt: null,
            minQuantity: { lte: quantity },
            OR: [
              { maxQuantity: null },
              { maxQuantity: { gte: quantity } }
            ]
          },
          orderBy: {
            minQuantity: 'desc'
          },
          take: 1
        }
      }
    })

    if (defaultPriceList && defaultPriceList.productPrices.length > 0) {
      return Number(defaultPriceList.productPrices[0].price)
    }

    // Si no hay precio en listas, retornar null (se usará basePrice del producto)
    return null
  }

  /**
   * Inicializa el precio mesón (lista por defecto)
   * Se debe ejecutar una vez al inicio
   */
  static async initializeDefaultPriceList() {
    // Verificar si ya existe
    const existing = await prisma.priceList.findFirst({
      where: {
        isDefault: true,
        deletedAt: null
      }
    })

    if (existing) {
      return existing
    }

    // Crear precio mesón
    const defaultPriceList = await prisma.priceList.create({
      data: {
        name: 'Precio Mesón',
        description: 'Precio estándar para todos los usuarios',
        type: 'STANDARD',
        isDefault: true,
        active: true
      }
    })

    // Copiar precios base de productos a la lista por defecto
    const products = await prisma.product.findMany({
      where: {
        active: true,
        deletedAt: null
      },
      select: {
        id: true,
        basePrice: true
      }
    })

    if (products.length > 0) {
      await prisma.productPrice.createMany({
        data: products.map(product => ({
          productId: product.id,
          priceListId: defaultPriceList.id,
          price: product.basePrice,
          minQuantity: 1,
          active: true
        }))
      })
    }

    return defaultPriceList
  }
}

