/**
 * Utilidades para verificar visibilidad de precios
 * Los precios solo son visibles para usuarios autenticados y validados
 */

import { Session } from "next-auth"

/**
 * Verifica si el usuario puede ver precios
 * Requisitos:
 * - Usuario debe estar autenticado
 * - Usuario debe estar validado por un administrador
 * 
 * @param session - Sesión del usuario de NextAuth
 * @returns true si el usuario puede ver precios, false en caso contrario
 */
export function canViewPrices(session: Session | null | undefined): boolean {
  if (!session?.user) {
    return false
  }
  
  // El usuario debe estar validado para ver precios
  return Boolean(session.user.validated)
}

/**
 * Verifica si el usuario está autenticado (pero no necesariamente validado)
 * 
 * @param session - Sesión del usuario de NextAuth
 * @returns true si el usuario está autenticado
 */
export function isAuthenticated(session: Session | null | undefined): boolean {
  return Boolean(session?.user)
}

/**
 * Verifica si el usuario está validado
 * 
 * @param session - Sesión del usuario de NextAuth
 * @returns true si el usuario está validado
 */
export function isValidated(session: Session | null | undefined): boolean {
  return Boolean(session?.user?.validated)
}

/**
 * Obtiene el mensaje apropiado según el estado del usuario
 * 
 * @param session - Sesión del usuario de NextAuth
 * @returns Mensaje para mostrar al usuario
 */
export function getPriceVisibilityMessage(session: Session | null | undefined): string {
  if (!isAuthenticated(session)) {
    return "Inicia sesión para ver precios"
  }
  
  if (!isValidated(session)) {
    return "Tu cuenta está en revisión. Los precios estarán disponibles una vez validada."
  }
  
  return ""
}



