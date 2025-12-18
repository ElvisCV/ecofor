# Integración con Laudus ERP

Este directorio contiene todos los servicios de integración con el sistema ERP Laudus.

## 📋 Estado Actual

**⚠️ IMPORTANTE**: Esta integración está implementada en modo **MOCK/STUB** porque aún no se tiene acceso al sistema Laudus real. El código está preparado para conectarse cuando se tenga acceso.

## 🏗️ Estructura

```
src/services/laudus/
├── types.ts                      # Tipos e interfaces
├── orderExporter.ts              # Exportación de pedidos a Excel
├── stockImporter.ts              # Importación de stock desde Excel
├── statusSync.ts                 # Sincronización de estados
├── laudusIntegrationService.ts  # Servicio principal (fachada)
└── README.md                     # Esta documentación
```

## 🔧 Modos de Operación

El servicio soporta diferentes modos según el tipo de acceso disponible:

### 1. Modo MOCK (Actual - Desarrollo)
- **Uso**: Desarrollo sin acceso a Laudus
- **Configuración**: `LAUDUS_MODE=mock`
- **Comportamiento**: Simula operaciones sin hacer llamadas reales

### 2. Modo Excel (Recomendado Inicial)
- **Uso**: Cuando se puede exportar/importar archivos Excel
- **Configuración**: `LAUDUS_MODE=excel`
- **Comportamiento**: 
  - Exporta pedidos a Excel para cargar manualmente en Laudus
  - Importa stock desde Excel generado por Laudus

### 3. Modo API (Futuro)
- **Uso**: Cuando Laudus tenga API REST disponible
- **Configuración**: `LAUDUS_MODE=api` + credenciales
- **Comportamiento**: Comunicación directa vía HTTP

### 4. Modo Database (Futuro)
- **Uso**: Cuando haya acceso directo a BD de Laudus
- **Configuración**: `LAUDUS_MODE=database` + connection string
- **Comportamiento**: Consultas directas a base de datos

## 📤 Exportación de Pedidos

### Formato Excel Actual

El formato actual está basado en los requerimientos de las entrevistas. **DEBE VALIDARSE** con Óscar cuando se tenga acceso a Laudus.

**Hoja "Pedido"**:
- Número de Pedido
- Fecha
- Tipo (COMPRA/COTIZACION)
- RUT Cliente
- Nombre Cliente
- Email
- Teléfono
- Dirección Envío
- Ciudad
- Método Envío
- Subtotal
- Descuento
- Costo Envío
- Total
- Notas

**Hoja "Items"**:
- Código Producto (SKU)
- Nombre Producto
- Cantidad
- Precio Unitario
- Descuento
- Subtotal
- Unidad

### Uso

```typescript
import { getLaudusService } from '@/services/laudus/laudusIntegrationService'

const service = getLaudusService()

// Exportar un pedido
const result = await service.exportOrder(orderId)
if (result.success) {
  console.log(`Excel generado: ${result.filePath}`)
}

// Exportar múltiples pedidos
const result = await service.exportMultipleOrders([orderId1, orderId2])
```

## 📥 Importación de Stock

### Formato Excel Esperado

Basado en requerimientos: "código, nombre del producto y el stock"

**Formatos soportados**:
1. `[codigo, stock]` - Formato mínimo
2. `[codigo, nombre, stock]` - Formato completo
3. `[codigo, nombre, stock, precioBase, precioMayoreo]` - Con precios

### Uso

```typescript
import { getLaudusService } from '@/services/laudus/laudusIntegrationService'

const service = getLaudusService()

// Importar desde archivo
const result = await service.importStock('/path/to/stock.xlsx', {
  updateOnly: true,      // Solo actualizar productos existentes
  createMissing: false  // No crear productos nuevos
})

console.log(`Importados: ${result.imported}`)
console.log(`Errores: ${result.errors.length}`)
```

## 🔄 Sincronización de Estados

### Proceso

1. **Exportación**: Pedidos se exportan a Excel y se cargan en Laudus
2. **Procesamiento**: Laudus procesa los pedidos (facturación, despacho, etc.)
3. **Sincronización**: Se sincronizan estados desde Laudus hacia la página

### Estados Mapeados

| Laudus | Página Web |
|--------|------------|
| RECIBIDO | RECIBIDO |
| VALIDANDO | VALIDANDO |
| APROBADO | APROBADO |
| FACTURADO | APROBADO |
| PREPARANDO | PREPARANDO |
| LISTO | LISTO |
| DESPACHADO | EN_RUTA |
| EN_TRANSITO | EN_RUTA |
| ENTREGADO | ENTREGADO |
| CANCELADO | CANCELADO |

### Uso

```typescript
import { getLaudusService } from '@/services/laudus/laudusIntegrationService'

const service = getLaudusService()

// Sincronizar todos los estados
const result = await service.syncStatus()
console.log(`Actualizados: ${result.ordersUpdated}`)
```

## ⚙️ Configuración

### Variables de Entorno

```env
# Modo de integración
LAUDUS_MODE=mock  # mock | excel | api | database

# Rutas para modo Excel
LAUDUS_EXPORT_PATH=/path/to/exports
LAUDUS_IMPORT_PATH=/path/to/imports

# Configuración para modo API (cuando esté disponible)
LAUDUS_API_URL=https://api.laudus.cl
LAUDUS_API_KEY=your-api-key
LAUDUS_API_SECRET=your-api-secret

# Configuración para modo Database (si hay acceso)
LAUDUS_DATABASE_URL=postgresql://...

# Sincronización automática
LAUDUS_SYNC_INTERVAL=60  # minutos
LAUDUS_AUTO_SYNC=false   # true para activar
```

## 📝 Próximos Pasos

### Cuando se tenga acceso a Laudus:

1. **Validar formato Excel**
   - Reunirse con Óscar
   - Confirmar columnas exactas
   - Verificar orden de columnas
   - Probar importación real

2. **Implementar sincronización real**
   - Si hay API: Implementar `syncStatusFromAPI()`
   - Si hay BD: Implementar `syncStatusFromDatabase()`
   - Si solo Excel: Implementar `syncStatusFromExcel()`

3. **Automatizar procesos**
   - Job nocturno para importar stock
   - Job periódico para sincronizar estados
   - Notificaciones cuando cambien estados

4. **Testing**
   - Probar exportación con pedidos reales
   - Verificar que se pueden importar en Laudus
   - Validar sincronización bidireccional

## 🚨 Notas Importantes

- **Formato Excel**: El formato actual es una aproximación basada en requerimientos. **DEBE VALIDARSE** con el formato real de Laudus.

- **Sincronización**: Por ahora está en modo mock. Cuando se tenga acceso, implementar la lógica real según el método disponible (API, BD, Excel).

- **Mapeo de Estados**: Los estados pueden variar entre sistemas. Ajustar el mapeo en `statusSync.ts` según corresponda.

- **Errores**: Todos los errores se registran en consola. En producción, considerar logging más robusto.

## 📞 Contacto

Para dudas sobre el formato o integración, contactar con:
- **Óscar Horóstica** (Cliente)
- **Equipo de Desarrollo**



