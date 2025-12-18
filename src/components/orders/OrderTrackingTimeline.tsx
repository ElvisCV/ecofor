'use client'

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui"
import { Clock, Package, CheckCircle, Truck, AlertCircle, XCircle, FileText } from 'lucide-react'

interface StatusHistory {
  id: string
  fromStatus: string | null
  toStatus: string
  changedAt: string
  reason?: string
  notes?: string
}

interface OrderTrackingTimelineProps {
  orderId: string
  currentStatus: string
  history?: StatusHistory[]
}

const STATUS_CONFIG: Record<string, {
  label: string
  icon: React.ComponentType<{ className?: string }>
  color: string
  bgColor: string
  borderColor: string
  description: string
}> = {
  RECIBIDO: {
    label: 'Recibido',
    icon: Package,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-300',
    description: 'Tu pedido ha sido recibido y está siendo procesado'
  },
  VALIDANDO: {
    label: 'En Validación',
    icon: Clock,
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-300',
    description: 'Estamos validando tu pedido y stock disponible'
  },
  APROBADO: {
    label: 'Aprobado',
    icon: CheckCircle,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-300',
    description: 'Tu pedido ha sido aprobado y será preparado pronto'
  },
  PREPARANDO: {
    label: 'Preparando',
    icon: Package,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-300',
    description: 'Estamos preparando tu pedido para envío'
  },
  LISTO: {
    label: 'Listo para Envío',
    icon: CheckCircle,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-300',
    description: 'Tu pedido está listo y será enviado pronto'
  },
  EN_RUTA: {
    label: 'En Camino',
    icon: Truck,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-50',
    borderColor: 'border-indigo-300',
    description: 'Tu pedido está en camino a su destino'
  },
  ENTREGADO: {
    label: 'Entregado',
    icon: CheckCircle,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-300',
    description: 'Tu pedido ha sido entregado exitosamente'
  },
  COTIZACION: {
    label: 'Cotización',
    icon: FileText,
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-300',
    description: 'Cotización pendiente de aprobación'
  },
  CANCELADO: {
    label: 'Cancelado',
    icon: XCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-300',
    description: 'Tu pedido ha sido cancelado'
  },
  RECHAZADO: {
    label: 'Rechazado',
    icon: XCircle,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-300',
    description: 'Tu pedido ha sido rechazado'
  }
}

const STATUS_ORDER = [
  'RECIBIDO',
  'VALIDANDO',
  'APROBADO',
  'PREPARANDO',
  'LISTO',
  'EN_RUTA',
  'ENTREGADO'
]

export function OrderTrackingTimeline({ orderId, currentStatus, history = [] }: OrderTrackingTimelineProps) {
  // Si no hay historial, crear uno básico con el estado actual
  const displayHistory = history.length > 0 
    ? history.sort((a, b) => new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime())
    : [{
        id: 'initial',
        fromStatus: null,
        toStatus: currentStatus,
        changedAt: new Date().toISOString(),
        reason: 'Pedido creado',
        notes: undefined
      }]

  // Obtener todos los estados posibles hasta el estado actual
  const currentStatusIndex = STATUS_ORDER.indexOf(currentStatus)
  const allStatuses = STATUS_ORDER.slice(0, currentStatusIndex + 1)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Truck className="h-5 w-5" />
          Seguimiento del Pedido
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {allStatuses.map((status, index) => {
            const config = STATUS_CONFIG[status] || STATUS_CONFIG.RECIBIDO
            const StatusIcon = config.icon
            const isCompleted = index <= currentStatusIndex
            const isCurrent = status === currentStatus
            const historyEntry = displayHistory.find(h => h.toStatus === status)

            return (
              <div key={status} className="relative">
                {/* Línea conectora */}
                {index < allStatuses.length - 1 && (
                  <div className={`absolute left-4 top-12 bottom-0 w-0.5 ${
                    isCompleted ? 'bg-gradient-to-b from-emerald-400 to-gray-200' : 'bg-gray-200'
                  }`} />
                )}

                {/* Icono de estado */}
                <div className="flex items-start gap-4">
                  <div className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                    isCurrent 
                      ? `${config.bgColor} ${config.borderColor} ring-2 ring-offset-2 ring-${config.color.split('-')[1]}-300`
                      : isCompleted
                      ? `${config.bgColor} ${config.borderColor}`
                      : 'bg-gray-100 border-gray-300'
                  }`}>
                    <StatusIcon className={`h-4 w-4 ${
                      isCurrent || isCompleted ? config.color : 'text-gray-400'
                    }`} />
                  </div>

                  {/* Contenido del estado */}
                  <div className="flex-1 pb-6">
                    <div className={`rounded-lg p-4 border-2 ${
                      isCurrent 
                        ? `${config.bgColor} ${config.borderColor} shadow-md`
                        : isCompleted
                        ? `${config.bgColor} ${config.borderColor}`
                        : 'bg-gray-50 border-gray-200'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className={`font-semibold ${
                          isCurrent || isCompleted ? config.color : 'text-gray-500'
                        }`}>
                          {config.label}
                        </h4>
                        {isCurrent && (
                          <span className="text-xs font-medium px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                            Estado Actual
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mb-2">
                        {config.description}
                      </p>
                      {historyEntry && (
                        <div className="text-xs text-gray-500 space-y-1">
                          <div>
                            {formatDate(historyEntry.changedAt)}
                          </div>
                          {historyEntry.reason && (
                            <div className="italic">
                              {historyEntry.reason}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

