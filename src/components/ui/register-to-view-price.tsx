"use client"

import { AlertCircle, LogIn, UserPlus } from "lucide-react"
import { Button } from "./button"
import Link from "next/link"
import { Alert, AlertDescription } from "./alert"

interface RegisterToViewPriceProps {
  className?: string
  variant?: "default" | "compact" | "inline"
}

/**
 * Componente que se muestra cuando el usuario no puede ver precios
 * Motiva al usuario a registrarse o iniciar sesión para ver precios
 */
export function RegisterToViewPrice({ 
  className = "", 
  variant = "default" 
}: RegisterToViewPriceProps) {
  
  if (variant === "inline") {
    return (
      <div className={`flex items-center gap-2 text-sm text-gray-600 ${className}`}>
        <AlertCircle className="h-4 w-4 text-amber-500" />
        <span>Inicia sesión para ver precios</span>
      </div>
    )
  }

  if (variant === "compact") {
    return (
      <div className={`bg-amber-50 border border-amber-200 rounded-lg p-3 ${className}`}>
        <div className="flex items-center gap-2 text-sm text-amber-800">
          <AlertCircle className="h-4 w-4 flex-shrink-0" />
          <span className="font-medium">Regístrate para ver precios</span>
        </div>
        <div className="flex gap-2 mt-2">
          <Link href="/auth/login">
            <Button size="sm" variant="outline" className="h-8 text-xs">
              <LogIn className="h-3 w-3 mr-1" />
              Iniciar Sesión
            </Button>
          </Link>
          <Link href="/auth/registro">
            <Button size="sm" className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700">
              <UserPlus className="h-3 w-3 mr-1" />
              Registrarse
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  // Variant "default"
  return (
    <Alert className={`border-amber-200 bg-amber-50 ${className}`}>
      <AlertCircle className="h-5 w-5 text-amber-600" />
      <AlertDescription className="space-y-3">
        <div>
          <p className="font-semibold text-amber-900 mb-1">
            Precios disponibles para usuarios registrados
          </p>
          <p className="text-sm text-amber-800">
            Regístrate o inicia sesión para ver precios y realizar compras. 
            Tu cuenta será validada por nuestro equipo en breve.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/auth/login">
            <Button variant="outline" size="sm" className="border-amber-300 text-amber-700 hover:bg-amber-100">
              <LogIn className="h-4 w-4 mr-2" />
              Iniciar Sesión
            </Button>
          </Link>
          <Link href="/auth/registro">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700">
              <UserPlus className="h-4 w-4 mr-2" />
              Registrarse
            </Button>
          </Link>
        </div>
      </AlertDescription>
    </Alert>
  )
}



