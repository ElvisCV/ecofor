'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge, Input, Alert, AlertDescription, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui"
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter, useParams } from 'next/navigation'
import { HydrationBoundary } from "@/components/HydrationBoundary"
import { 
  ArrowLeft, 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  Upload,
  DollarSign,
  Package,
  Search
} from 'lucide-react'

interface PriceList {
  id: string
  name: string
  description: string | null
  type: string
  active: boolean
  isDefault: boolean
}

interface ProductPrice {
  id: string
  productId: string
  price: number
  minQuantity: number
  maxQuantity: number | null
  active: boolean
  product: {
    id: string
    name: string
    sku: string
  }
}

interface User {
  id: string
  email: string
  name: string
  type: string
}

export default function PriceListDetailPage() {
  const { data: session } = useSession()
  const router = useRouter()
  const params = useParams()
  const listId = params.id as string

  const [priceList, setPriceList] = useState<PriceList | null>(null)
  const [productPrices, setProductPrices] = useState<ProductPrice[]>([])
  const [assignedUsers, setAssignedUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'products' | 'users'>('products')
  const [showAddProductModal, setShowAddProductModal] = useState(false)
  const [showAssignUserModal, setShowAssignUserModal] = useState(false)

  useEffect(() => {
    if (session?.user?.role !== 'ADMIN') {
      router.push('/admin/precios')
      return
    }
    loadData()
  }, [listId, session])

  const loadData = async () => {
    try {
      setLoading(true)
      
      // Cargar lista
      const listResponse = await fetch(`/api/admin/price-lists/${listId}`)
      if (listResponse.ok) {
        const listData = await listResponse.json()
        setPriceList(listData.priceList)
      }

      // Cargar productos
      const productsResponse = await fetch(`/api/admin/price-lists/${listId}/products`)
      if (productsResponse.ok) {
        const productsData = await productsResponse.json()
        // Convertir Decimal a number si es necesario
        const formattedPrices = (productsData.productPrices || []).map((pp: any) => ({
          ...pp,
          price: typeof pp.price === 'object' && pp.price !== null ? Number(pp.price) : pp.price
        }))
        setProductPrices(formattedPrices)
      } else {
        console.error('Error cargando productos:', productsResponse.status, productsResponse.statusText)
      }

      // Cargar usuarios asignados
      const usersResponse = await fetch(`/api/admin/all-users`)
      if (usersResponse.ok) {
        const usersData = await usersResponse.json()
        // Filtrar usuarios que tienen esta lista asignada
        const filtered = (usersData.users || []).filter((u: any) => u.priceListId === listId)
        setAssignedUsers(filtered)
      }
    } catch (error) {
      console.error('Error cargando datos:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteProductPrice = async (priceId: string) => {
    if (!confirm('¿Eliminar este precio?')) return

    try {
      const response = await fetch(`/api/admin/price-lists/${listId}/products/${priceId}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Error al eliminar')
      await loadData()
    } catch (error) {
      console.error('Error:', error)
      alert('Error al eliminar precio')
    }
  }

  if (loading) {
    return <div className="container mx-auto p-6">Cargando...</div>
  }

  if (!priceList) {
    return (
      <div className="container mx-auto p-6">
        <Alert>
          <AlertDescription>Lista de precios no encontrada</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <HydrationBoundary>
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div>
          <Button
            variant="ghost"
            onClick={() => router.push('/admin/precios')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Listas de Precios
          </Button>
          <h1 className="text-3xl font-bold">{priceList.name}</h1>
          <p className="text-gray-600 mt-2">{priceList.description}</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b">
          <Button
            variant={activeTab === 'products' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('products')}
          >
            <Package className="mr-2 h-4 w-4" />
            Productos ({productPrices.length})
          </Button>
          <Button
            variant={activeTab === 'users' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('users')}
          >
            <Users className="mr-2 h-4 w-4" />
            Usuarios ({assignedUsers.length})
          </Button>
        </div>

        {/* Contenido de tabs */}
        {activeTab === 'products' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Productos en esta Lista</CardTitle>
                  <CardDescription>
                    Gestiona los precios de los productos en esta lista
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={async () => {
                      if (!confirm('¿Sincronizar todos los productos del sistema con esta lista? Se agregarán productos que no tienen precio usando su precio base.')) return
                      
                      try {
                        const response = await fetch(`/api/admin/price-lists/${listId}/sync-products`, {
                          method: 'POST'
                        })
                        
                        if (!response.ok) throw new Error('Error al sincronizar')
                        
                        const result = await response.json()
                        alert(`Sincronización completada: ${result.added} productos agregados`)
                        await loadData()
                      } catch (error) {
                        alert('Error al sincronizar productos')
                      }
                    }}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    Sincronizar Todos
                  </Button>
                  <Button onClick={() => setShowAddProductModal(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    Agregar Producto
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead>Cantidad Mín.</TableHead>
                    <TableHead>Cantidad Máx.</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {productPrices.map((productPrice) => (
                    <TableRow key={productPrice.id}>
                      <TableCell>{productPrice.product.name}</TableCell>
                      <TableCell>{productPrice.product.sku}</TableCell>
                      <TableCell>${productPrice.price.toLocaleString()}</TableCell>
                      <TableCell>{productPrice.minQuantity}</TableCell>
                      <TableCell>{productPrice.maxQuantity || 'Sin límite'}</TableCell>
                      <TableCell>
                        <Badge variant={productPrice.active ? 'default' : 'secondary'}>
                          {productPrice.active ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteProductPrice(productPrice.id)}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {productPrices.length === 0 && (
                <Alert>
                  <AlertDescription>
                    No hay productos en esta lista. Agrega productos para comenzar.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {activeTab === 'users' && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Usuarios Asignados</CardTitle>
                  <CardDescription>
                    Usuarios que tienen esta lista de precios asignada
                  </CardDescription>
                </div>
                <Button onClick={() => setShowAssignUserModal(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Asignar Usuario
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assignedUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge>{user.type}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            if (!confirm('¿Remover asignación?')) return
                            try {
                              await fetch(`/api/admin/users/${user.id}/price-list`, {
                                method: 'DELETE'
                              })
                              await loadData()
                            } catch (error) {
                              alert('Error al remover asignación')
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {assignedUsers.length === 0 && (
                <Alert>
                  <AlertDescription>
                    No hay usuarios asignados a esta lista. Asigna usuarios para que vean estos precios.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {/* Modales */}
        {showAddProductModal && (
          <AddProductPriceModal
            priceListId={listId}
            onClose={() => {
              setShowAddProductModal(false)
              loadData()
            }}
          />
        )}

        {showAssignUserModal && (
          <AssignUserModal
            priceListId={listId}
            onClose={() => {
              setShowAssignUserModal(false)
              loadData()
            }}
          />
        )}
      </div>
    </HydrationBoundary>
  )
}

// Componente para agregar producto a lista
function AddProductPriceModal({ priceListId, onClose }: { priceListId: string, onClose: () => void }) {
  const [products, setProducts] = useState<any[]>([])
  const [selectedProductId, setSelectedProductId] = useState('')
  const [price, setPrice] = useState('')
  const [minQuantity, setMinQuantity] = useState('1')
  const [maxQuantity, setMaxQuantity] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/products')
      .then(res => res.json())
      .then(data => setProducts(data.products || []))
      .catch(console.error)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(`/api/admin/price-lists/${priceListId}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProductId,
          price: parseFloat(price),
          minQuantity: parseInt(minQuantity),
          maxQuantity: maxQuantity ? parseInt(maxQuantity) : null
        })
      })

      if (!response.ok) throw new Error('Error al agregar')
      onClose()
    } catch (error) {
      alert('Error al agregar producto')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Agregar Producto a Lista</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Producto *</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full p-2 border rounded"
                required
              >
                <option value="">Seleccionar producto...</option>
                {products.map(product => (
                  <option key={product.id} value={product.id}>
                    {product.name} ({product.sku})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Precio *</label>
              <Input
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Cantidad Mín. *</label>
                <Input
                  type="number"
                  value={minQuantity}
                  onChange={(e) => setMinQuantity(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Cantidad Máx.</label>
                <Input
                  type="number"
                  value={maxQuantity}
                  onChange={(e) => setMaxQuantity(e.target.value)}
                  placeholder="Sin límite"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Agregando...' : 'Agregar'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

// Componente para asignar usuario
function AssignUserModal({ priceListId, onClose }: { priceListId: string, onClose: () => void }) {
  const [users, setUsers] = useState<any[]>([])
  const [selectedUserId, setSelectedUserId] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch('/api/admin/all-users')
      .then(res => res.json())
      .then(data => setUsers(data.users || []))
      .catch(console.error)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch(`/api/admin/users/${selectedUserId}/price-list`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceListId })
      })

      if (!response.ok) throw new Error('Error al asignar')
      onClose()
    } catch (error) {
      alert('Error al asignar usuario')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Asignar Usuario a Lista</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Usuario *</label>
              <select
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                className="w-full p-2 border rounded"
                required
              >
                <option value="">Seleccionar usuario...</option>
                {users.map(user => (
                  <option key={user.id} value={user.id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Asignando...' : 'Asignar'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

