'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, Badge, Button } from "@/components/ui"
import { OrderTrackingTimeline } from '@/components/orders/OrderTrackingTimeline'
import { 
  ArrowLeft, 
  Package, 
  MapPin, 
  Calendar, 
  Download,
  Loader2,
  AlertCircle
} from 'lucide-react'

interface OrderItem {
  id: string
  productName: string
  productSku: string
  quantity: number
  unitPrice: number
  subtotal: number
  productUnit: string
  discount: number
  product: {
    name: string
    sku: string
    category: {
      name: string
    }
  }
}

interface StatusHistory {
  id: string
  fromStatus: string | null
  toStatus: string
  changedAt: string
  reason?: string
  notes?: string
}

interface Order {
  id: string
  orderNumber: string
  status: string
  type: string
  total: number
  subtotal: number
  discountAmount: number
  shippingCost: number
  shippingAddress: string
  shippingCity?: string
  shippingMethod: string
  customerNotes?: string
  createdAt: string
  items: OrderItem[]
  statusHistory?: StatusHistory[]
}

export default function OrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { data: session, status: sessionStatus } = useSession()
  const router = useRouter()
  const [orderId, setOrderId] = useState<string | null>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [downloadingPDF, setDownloadingPDF] = useState(false)

  useEffect(() => {
    params.then(resolved => {
      setOrderId(resolved.orderId)
    })
  }, [params])

  useEffect(() => {
    if (sessionStatus === 'unauthenticated') {
      router.push('/auth/login?redirect=/mis-pedidos')
    }
  }, [sessionStatus, router])

  useEffect(() => {
    if (orderId && session) {
      loadOrderDetails()
    }
  }, [orderId, session])

  const loadOrderDetails = async () => {
    if (!orderId) return

    try {
      setLoading(true)
      setError(null)

      const response = await fetch(`/api/orders/${orderId}`, {
        credentials: 'include'
      })

      if (!response.ok) {
        if (response.status === 404) {
          setError('Pedido no encontrado')
        } else if (response.status === 401) {
          setError('No autorizado para ver este pedido')
        } else {
          setError('Error al cargar el pedido')
        }
        return
      }

      const data = await response.json()
      setOrder(data.order)
    } catch (err) {
      console.error('Error loading order:', err)
      setError('Error de conexión al cargar el pedido')
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-CL', {
      style: 'currency',
      currency: 'CLP'
    }).format(price)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleDownloadPDF = async () => {
    if (!order) return

    try {
      setDownloadingPDF(true)
      const url = `/api/orders/${order.id}/download-pdf?t=${Date.now()}`
      const link = document.createElement('a')
      link.href = url
      link.download = `comprobante-${order.orderNumber}.pdf`
      link.style.display = 'none'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      setTimeout(() => {
        setDownloadingPDF(false)
      }, 1000)
    } catch (error) {
      console.error('Error downloading PDF:', error)
      setDownloadingPDF(false)
      alert('Error al descargar el PDF. Por favor, inténtalo de nuevo.')
    }
  }

  if (sessionStatus === 'loading' || loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="container mx-auto p-6">
        <Button
          variant="ghost"
          onClick={() => router.push('/mis-pedidos')}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a Mis Pedidos
        </Button>
        <Card>
          <CardContent className="p-8 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              {error || 'Pedido no encontrado'}
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              {error || 'El pedido que buscas no existe o no tienes permiso para verlo.'}
            </p>
            <Button onClick={() => router.push('/mis-pedidos')}>
              Volver a Mis Pedidos
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button
            variant="ghost"
            onClick={() => router.push('/mis-pedidos')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Mis Pedidos
          </Button>
          <h1 className="text-3xl font-bold">Pedido {order.orderNumber}</h1>
          <p className="text-gray-600 mt-1">
            Creado el {formatDate(order.createdAt)}
          </p>
        </div>
        <Button
          onClick={handleDownloadPDF}
          disabled={downloadingPDF}
          variant="outline"
        >
          {downloadingPDF ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generando...
            </>
          ) : (
            <>
              <Download className="h-4 w-4 mr-2" />
              Descargar PDF
            </>
          )}
        </Button>
      </div>

      {/* Tracking Timeline */}
      <OrderTrackingTimeline
        orderId={order.id}
        currentStatus={order.status}
        history={order.statusHistory || []}
      />

      {/* Detalles del Pedido */}
      <Card>
        <CardHeader>
          <CardTitle>Detalles del Pedido</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Productos */}
          <div>
            <h3 className="font-semibold mb-3">Productos ({order.items.length})</h3>
            <div className="space-y-3">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="bg-gray-50 rounded-lg p-4 border border-gray-200"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h4 className="font-semibold">{item.productName}</h4>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="secondary" className="text-xs">
                          SKU: {item.productSku}
                        </Badge>
                        <Badge variant="secondary" className="text-xs bg-emerald-100 text-emerald-800">
                          {item.product.category.name}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 mt-2">
                        <span className="font-medium">{item.quantity} {item.productUnit}</span> × {formatPrice(item.unitPrice)}
                        {item.discount > 0 && (
                          <span className="text-emerald-600 ml-2">
                            ({item.discount}% descuento)
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="text-right ml-4">
                      <p className="font-bold text-lg">
                        {formatPrice(item.subtotal)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Información de Envío */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-semibold mb-3 flex items-center">
                <MapPin className="h-4 w-4 mr-2 text-emerald-600" />
                Información de Envío
              </h3>
              <div className="space-y-2 text-sm">
                <p><span className="font-medium">Dirección:</span> {order.shippingAddress}</p>
                {order.shippingCity && (
                  <p><span className="font-medium">Ciudad:</span> {order.shippingCity}</p>
                )}
                <p><span className="font-medium">Método:</span> {
                  order.shippingCost === 0 
                    ? "Despacho gratuito" 
                    : order.shippingMethod
                }</p>
                {order.customerNotes && (
                  <p><span className="font-medium">Notas:</span> {order.customerNotes}</p>
                )}
              </div>
            </div>

            {/* Resumen de Precios */}
            <div>
              <h3 className="font-semibold mb-3">Resumen de Precios</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">{formatPrice(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Descuentos:</span>
                    <span className="font-medium">-{formatPrice(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">Envío:</span>
                  <span className="font-medium">
                    {order.shippingCost === 0 ? "Gratis" : formatPrice(order.shippingCost)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-lg border-t border-gray-300 pt-2 mt-2">
                  <span>Total:</span>
                  <span className="text-emerald-700">{formatPrice(order.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

