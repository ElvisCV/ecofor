'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, Button, Badge, Input } from "@/components/ui"
import { ArrowLeft, Search, Check, X, Package, Sparkles, Loader2 } from 'lucide-react'
import { HydrationBoundary } from "@/components/HydrationBoundary"

interface Product {
  id: string
  name: string
  sku: string
  basePrice: number
  stock: number
  category: {
    name: string
    slug: string
  }
  featured: boolean
  active: boolean
}

export default function AdminOfertasPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [updating, setUpdating] = useState<string | null>(null)
  const [featuredCount, setFeaturedCount] = useState(0)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login?redirect=/admin/ofertas')
    } else if (session?.user?.role !== 'ADMIN' && session?.user?.role !== 'VENDEDOR') {
      router.push('/dashboard')
    }
  }, [status, session, router])

  useEffect(() => {
    if (session?.user?.role === 'ADMIN' || session?.user?.role === 'VENDEDOR') {
      loadProducts()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  const loadProducts = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/products?includeInactive=false')
      
      if (!response.ok) throw new Error('Error al cargar productos')
      
      const data = await response.json()
      setProducts(data.products || [])
      
      // Contar productos destacados
      const featured = (data.products || []).filter((p: Product) => p.featured).length
      setFeaturedCount(featured)
    } catch (error) {
      console.error('Error loading products:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleFeatured = async (productId: string, currentFeatured: boolean) => {
    try {
      setUpdating(productId)
      
      const response = await fetch(`/api/admin/products/${productId}/featured`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: !currentFeatured })
      })

      if (!response.ok) throw new Error('Error al actualizar')

      // Actualizar estado local
      setProducts(prev => prev.map(p => 
        p.id === productId ? { ...p, featured: !currentFeatured } : p
      ))

      // Actualizar contador
      setFeaturedCount(prev => currentFeatured ? prev - 1 : prev + 1)
    } catch (error) {
      console.error('Error updating featured:', error)
      alert('Error al actualizar el producto')
    } finally {
      setUpdating(null)
    }
  }

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.category.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (status === 'loading' || loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      </div>
    )
  }

  if (session?.user?.role !== 'ADMIN' && session?.user?.role !== 'VENDEDOR') {
    return null
  }

  return (
    <HydrationBoundary>
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Button
              variant="ghost"
              onClick={() => router.push('/dashboard')}
              className="mb-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver al Dashboard
            </Button>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Sparkles className="h-8 w-8 text-emerald-600" />
              Gestión de Ofertas Especiales
            </h1>
            <p className="text-gray-600 mt-2">
              Selecciona los productos que aparecerán en la sección "Ofertas Especiales" de la página principal
            </p>
          </div>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total de Productos</p>
                  <p className="text-2xl font-bold text-gray-900">{products.length}</p>
                </div>
                <Package className="h-8 w-8 text-gray-400" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Productos Destacados</p>
                  <p className="text-2xl font-bold text-emerald-600">{featuredCount}</p>
                </div>
                <Sparkles className="h-8 w-8 text-emerald-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Disponibles</p>
                  <p className="text-2xl font-bold text-blue-600">{products.length - featuredCount}</p>
                </div>
                <Package className="h-8 w-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Búsqueda */}
        <Card>
          <CardHeader>
            <CardTitle>Buscar Productos</CardTitle>
            <CardDescription>
              Busca por nombre, SKU o categoría
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
              <Input
                type="text"
                placeholder="Buscar productos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Lista de productos */}
        <Card>
          <CardHeader>
            <CardTitle>Productos</CardTitle>
            <CardDescription>
              {filteredProducts.length} producto(s) encontrado(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredProducts.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No se encontraron productos</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                      product.featured
                        ? 'bg-emerald-50 border-emerald-200'
                        : 'bg-white border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-gray-900">{product.name}</h3>
                        {product.featured && (
                          <Badge className="bg-emerald-600 text-white">
                            <Sparkles className="h-3 w-3 mr-1" />
                            Destacado
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <span>SKU: {product.sku}</span>
                        <span>•</span>
                        <span>{product.category.name}</span>
                        <span>•</span>
                        <span>Stock: {product.stock}</span>
                        <span>•</span>
                        <span className="font-semibold">${product.basePrice.toLocaleString('es-CL')}</span>
                      </div>
                    </div>
                    <div className="ml-4">
                      <Button
                        onClick={() => toggleFeatured(product.id, product.featured)}
                        disabled={updating === product.id}
                        variant={product.featured ? 'default' : 'outline'}
                        className={product.featured 
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                          : 'border-emerald-600 text-emerald-600 hover:bg-emerald-50'
                        }
                      >
                        {updating === product.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : product.featured ? (
                          <>
                            <X className="h-4 w-4 mr-2" />
                            Quitar
                          </>
                        ) : (
                          <>
                            <Check className="h-4 w-4 mr-2" />
                            Destacar
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </HydrationBoundary>
  )
}

