'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Badge, Input, Alert, AlertDescription } from "@/components/ui"
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { HydrationBoundary } from "@/components/HydrationBoundary"
import { 
  DollarSign, 
  Plus, 
  Edit, 
  Trash2, 
  Users, 
  Upload, 
  Download,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  ArrowLeft,
  FileSpreadsheet,
  Settings
} from 'lucide-react'

interface PriceList {
  id: string
  name: string
  description: string | null
  type: 'STANDARD' | 'WHOLESALE' | 'CUSTOM' | 'PROMOTIONAL'
  active: boolean
  isDefault: boolean
  createdAt: string
  updatedAt: string
  _count?: {
    productPrices: number
    users: number
  }
}

type PriceListType = 'STANDARD' | 'WHOLESALE' | 'CUSTOM' | 'PROMOTIONAL'

export default function PreciosPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [priceLists, setPriceLists] = useState<PriceList[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<PriceListType | 'ALL'>('ALL')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingList, setEditingList] = useState<PriceList | null>(null)

  // Verificar autenticación y permisos
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/login?redirect=/admin/precios')
      return
    }

    if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/')
      return
    }

    if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      loadPriceLists()
    }
  }, [status, session, router])

  const loadPriceLists = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/price-lists')
      if (!response.ok) throw new Error('Error al cargar listas')
      
      const data = await response.json()
      setPriceLists(data.priceLists || [])
    } catch (error) {
      console.error('Error cargando listas:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta lista de precios?')) return

    try {
      const response = await fetch(`/api/admin/price-lists/${id}`, {
        method: 'DELETE'
      })

      if (!response.ok) throw new Error('Error al eliminar')
      
      await loadPriceLists()
    } catch (error) {
      console.error('Error eliminando lista:', error)
      alert('Error al eliminar la lista')
    }
  }

  const handleToggleActive = async (list: PriceList) => {
    try {
      const response = await fetch(`/api/admin/price-lists/${list.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !list.active })
      })

      if (!response.ok) throw new Error('Error al actualizar')
      
      await loadPriceLists()
    } catch (error) {
      console.error('Error actualizando lista:', error)
      alert('Error al actualizar la lista')
    }
  }

  const filteredLists = priceLists.filter(list => {
    const matchesSearch = list.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         list.description?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === 'ALL' || list.type === filterType
    return matchesSearch && matchesType
  })

  const getTypeLabel = (type: PriceListType) => {
    const labels = {
      STANDARD: 'Estándar',
      WHOLESALE: 'Mayorista',
      CUSTOM: 'Personalizada',
      PROMOTIONAL: 'Promocional'
    }
    return labels[type]
  }

  const getTypeColor = (type: PriceListType) => {
    const colors = {
      STANDARD: 'bg-blue-100 text-blue-800',
      WHOLESALE: 'bg-green-100 text-green-800',
      CUSTOM: 'bg-purple-100 text-purple-800',
      PROMOTIONAL: 'bg-orange-100 text-orange-800'
    }
    return colors[type]
  }

  if (status === 'loading' || loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">Cargando...</div>
      </div>
    )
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
              <DollarSign className="h-8 w-8" />
              Gestión de Listas de Precios
            </h1>
            <p className="text-gray-600 mt-2">
              Administra las listas de precios y asigna precios personalizados a clientes
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => router.push('/admin/precios/importar')}
              variant="outline"
            >
              <Upload className="mr-2 h-4 w-4" />
              Importar Precios
            </Button>
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Nueva Lista
            </Button>
          </div>
        </div>

        {/* Filtros y búsqueda */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Buscar listas..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={filterType === 'ALL' ? 'default' : 'outline'}
                  onClick={() => setFilterType('ALL')}
                  size="sm"
                >
                  Todas
                </Button>
                <Button
                  variant={filterType === 'STANDARD' ? 'default' : 'outline'}
                  onClick={() => setFilterType('STANDARD')}
                  size="sm"
                >
                  Estándar
                </Button>
                <Button
                  variant={filterType === 'WHOLESALE' ? 'default' : 'outline'}
                  onClick={() => setFilterType('WHOLESALE')}
                  size="sm"
                >
                  Mayorista
                </Button>
                <Button
                  variant={filterType === 'CUSTOM' ? 'default' : 'outline'}
                  onClick={() => setFilterType('CUSTOM')}
                  size="sm"
                >
                  Personalizada
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de precios */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredLists.map((list) => (
            <Card key={list.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="flex items-center gap-2">
                      {list.name}
                      {list.isDefault && (
                        <Badge variant="default" className="text-xs">
                          Por Defecto
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription className="mt-1">
                      {list.description || 'Sin descripción'}
                    </CardDescription>
                  </div>
                  <div className="flex gap-1">
                    {list.active ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Badge className={getTypeColor(list.type)}>
                      {getTypeLabel(list.type)}
                    </Badge>
                    <span className="text-sm text-gray-500">
                      {list._count?.productPrices || 0} productos
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Users className="h-4 w-4" />
                    <span>{list._count?.users || 0} usuarios asignados</span>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => router.push(`/admin/precios/${list.id}`)}
                    >
                      <Settings className="mr-2 h-4 w-4" />
                      Gestionar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingList(list)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleActive(list)}
                    >
                      {list.active ? (
                        <XCircle className="h-4 w-4 text-red-500" />
                      ) : (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      )}
                    </Button>
                    {!list.isDefault && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(list.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredLists.length === 0 && !loading && (
          <Alert>
            <AlertDescription>
              No se encontraron listas de precios. Crea una nueva lista para comenzar.
            </AlertDescription>
          </Alert>
        )}

        {/* Modal de creación/edición */}
        {showCreateModal && (
          <CreatePriceListModal
            onClose={() => {
              setShowCreateModal(false)
              setEditingList(null)
            }}
            onSuccess={() => {
              setShowCreateModal(false)
              setEditingList(null)
              loadPriceLists()
            }}
            editingList={editingList}
          />
        )}
      </div>
    </HydrationBoundary>
  )
}

// Componente Modal para crear/editar lista
function CreatePriceListModal({ 
  onClose, 
  onSuccess, 
  editingList 
}: { 
  onClose: () => void
  onSuccess: () => void
  editingList: PriceList | null
}) {
  const [formData, setFormData] = useState({
    name: editingList?.name || '',
    description: editingList?.description || '',
    type: (editingList?.type || 'STANDARD') as PriceListType,
    isDefault: editingList?.isDefault || false
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const url = editingList 
        ? `/api/admin/price-lists/${editingList.id}`
        : '/api/admin/price-lists'
      
      const method = editingList ? 'PATCH' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) throw new Error('Error al guardar')

      onSuccess()
    } catch (error) {
      console.error('Error:', error)
      alert('Error al guardar la lista')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{editingList ? 'Editar Lista' : 'Nueva Lista de Precios'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre *</label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Descripción</label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Tipo *</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as PriceListType })}
                className="w-full p-2 border rounded"
                required
              >
                <option value="STANDARD">Estándar</option>
                <option value="WHOLESALE">Mayorista</option>
                <option value="CUSTOM">Personalizada</option>
                <option value="PROMOTIONAL">Promocional</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isDefault"
                checked={formData.isDefault}
                onChange={(e) => setFormData({ ...formData, isDefault: e.target.checked })}
                disabled={editingList ? !editingList.isDefault : false}
              />
              <label htmlFor="isDefault" className="text-sm">
                Marcar como lista por defecto
              </label>
            </div>

            <div className="flex gap-2 pt-4">
              <Button type="button" variant="outline" onClick={onClose} className="flex-1">
                Cancelar
              </Button>
              <Button type="submit" disabled={loading} className="flex-1">
                {loading ? 'Guardando...' : editingList ? 'Actualizar' : 'Crear'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

