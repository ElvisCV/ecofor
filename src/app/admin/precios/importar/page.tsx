'use client'

import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Alert, AlertDescription, Progress } from "@/components/ui"
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { HydrationBoundary } from "@/components/HydrationBoundary"
import { ArrowLeft, Upload, FileSpreadsheet, CheckCircle, AlertCircle, Download } from 'lucide-react'

export default function ImportarPreciosPage() {
  const router = useRouter()
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<any>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      if (selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls')) {
        setFile(selectedFile)
        setResult(null)
      } else {
        alert('Por favor, selecciona un archivo Excel (.xlsx o .xls)')
      }
    }
  }

  const handleUpload = async () => {
    if (!file) {
      alert('Por favor, selecciona un archivo')
      return
    }

    setUploading(true)
    setProgress(0)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/admin/precios/importar', {
        method: 'POST',
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Error al importar')
      }

      setResult(data)
      setProgress(100)
    } catch (error: any) {
      alert(error.message || 'Error al importar precios')
    } finally {
      setUploading(false)
    }
  }

  return (
    <HydrationBoundary>
      <div className="container mx-auto p-6 space-y-6">
        <div>
          <Button
            variant="ghost"
            onClick={() => router.push('/admin/precios')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a Listas de Precios
          </Button>
          <h1 className="text-3xl font-bold">Importar Precios desde Excel</h1>
          <p className="text-gray-600 mt-2">
            Carga masiva de precios desde un archivo Excel
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Formato del Archivo</CardTitle>
            <CardDescription>
              El archivo Excel debe tener las siguientes columnas:
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm"><strong>Columna A:</strong> SKU del Producto (requerido)</p>
              <p className="text-sm"><strong>Columna B:</strong> ID de Lista de Precios (requerido)</p>
              <p className="text-sm"><strong>Columna C:</strong> Precio (requerido)</p>
              <p className="text-sm"><strong>Columna D:</strong> Cantidad Mínima (opcional, default: 1)</p>
              <p className="text-sm"><strong>Columna E:</strong> Cantidad Máxima (opcional)</p>
            </div>

            <div className="mt-4 p-4 bg-gray-50 rounded">
              <p className="text-sm font-medium mb-2">Ejemplo:</p>
              <table className="text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-200">
                    <th className="border p-2">SKU</th>
                    <th className="border p-2">Lista ID</th>
                    <th className="border p-2">Precio</th>
                    <th className="border p-2">Min Qty</th>
                    <th className="border p-2">Max Qty</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border p-2">DISP91509</td>
                    <td className="border p-2">lista-123</td>
                    <td className="border p-2">28500</td>
                    <td className="border p-2">1</td>
                    <td className="border p-2">10</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                // Crear archivo de ejemplo
                const example = `SKU,Lista ID,Precio,Cantidad Mínima,Cantidad Máxima
DISP91509,lista-123,28500,1,10
OTRO123,lista-123,15000,1,`
                const blob = new Blob([example], { type: 'text/csv' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = 'ejemplo-importacion-precios.csv'
                a.click()
              }}
            >
              <Download className="mr-2 h-4 w-4" />
              Descargar Plantilla
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subir Archivo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <FileSpreadsheet className="h-12 w-12 mx-auto text-gray-400 mb-4" />
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                <Button variant="outline" asChild>
                  <span>
                    <Upload className="mr-2 h-4 w-4" />
                    Seleccionar Archivo Excel
                  </span>
                </Button>
              </label>
              {file && (
                <p className="mt-4 text-sm text-gray-600">
                  Archivo seleccionado: <strong>{file.name}</strong>
                </p>
              )}
            </div>

            {uploading && (
              <div className="space-y-2">
                <Progress value={progress} />
                <p className="text-sm text-center text-gray-600">
                  Importando precios... {progress}%
                </p>
              </div>
            )}

            <Button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="w-full"
            >
              {uploading ? 'Importando...' : 'Importar Precios'}
            </Button>
          </CardContent>
        </Card>

        {result && (
          <Alert variant={result.success ? 'default' : 'destructive'}>
            {result.success ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-medium">
                  {result.success ? 'Importación exitosa' : 'Error en importación'}
                </p>
                {result.success && (
                  <div>
                    <p>Precios importados: {result.imported}</p>
                    {result.errors && result.errors.length > 0 && (
                      <div className="mt-2">
                        <p className="font-medium">Errores:</p>
                        <ul className="list-disc list-inside">
                          {result.errors.slice(0, 5).map((error: string, i: number) => (
                            <li key={i} className="text-sm">{error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </AlertDescription>
          </Alert>
        )}
      </div>
    </HydrationBoundary>
  )
}

