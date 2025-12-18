# Script para cambiar entre entornos de base de datos
# Uso: .\scripts\switch-env.ps1 dev
#      .\scripts\switch-env.ps1 prod

param(
    [Parameter(Mandatory=$true)]
    [ValidateSet("dev", "prod", "check")]
    [string]$Environment
)

$ErrorActionPreference = "Stop"

function Show-Header {
    Write-Host ""
    Write-Host "════════════════════════════════════════" -ForegroundColor Cyan
    Write-Host "  Gestión de Entornos - ECOFOR Market" -ForegroundColor Cyan
    Write-Host "════════════════════════════════════════" -ForegroundColor Cyan
    Write-Host ""
}

function Check-EnvFile {
    param([string]$FilePath)
    
    if (Test-Path $FilePath) {
        $content = Get-Content $FilePath -Raw
        if ($content -match 'DATABASE_URL="([^"]+)"') {
            $dbUrl = $matches[1]
            # Ocultar credenciales para mostrar
            $dbUrl = $dbUrl -replace '://[^:]+:[^@]+@', '://***:***@'
            return $dbUrl
        }
    }
    return $null
}

if ($Environment -eq "check") {
    Show-Header
    Write-Host "📊 Verificando configuración actual..." -ForegroundColor Yellow
    Write-Host ""
    
    $currentDb = Check-EnvFile ".env.local"
    if ($currentDb) {
        Write-Host "✅ Base de datos actual (.env.local):" -ForegroundColor Green
        Write-Host "   $currentDb" -ForegroundColor Gray
    } else {
        Write-Host "⚠️  No se encontró .env.local" -ForegroundColor Yellow
    }
    
    Write-Host ""
    
    $devDb = Check-EnvFile ".env.development"
    if ($devDb) {
        Write-Host "🔧 Base de datos desarrollo (.env.development):" -ForegroundColor Cyan
        Write-Host "   $devDb" -ForegroundColor Gray
    } else {
        Write-Host "⚠️  No se encontró .env.development" -ForegroundColor Yellow
    }
    
    Write-Host ""
    
    $prodDb = Check-EnvFile ".env.production"
    if ($prodDb) {
        Write-Host "🔒 Base de datos producción (.env.production):" -ForegroundColor Red
        Write-Host "   $prodDb" -ForegroundColor Gray
    } else {
        Write-Host "⚠️  No se encontró .env.production" -ForegroundColor Yellow
    }
    
    Write-Host ""
    exit 0
}

Show-Header

if ($Environment -eq "dev") {
    Write-Host "🔧 Cambiando a entorno de DESARROLLO" -ForegroundColor Cyan
    Write-Host ""
    
    if (-not (Test-Path ".env.development")) {
        Write-Host "❌ Error: .env.development no existe" -ForegroundColor Red
        Write-Host "   Crea el archivo con la configuración de tu BD de desarrollo" -ForegroundColor Yellow
        exit 1
    }
    
    # Hacer backup de .env.local actual si existe
    if (Test-Path ".env.local") {
        $backupName = ".env.local.backup.$(Get-Date -Format 'yyyyMMddHHmmss')"
        Copy-Item ".env.local" $backupName
        Write-Host "💾 Backup creado: $backupName" -ForegroundColor Gray
    }
    
    Copy-Item ".env.development" ".env.local" -Force
    Write-Host "✅ Cambiado a base de datos de DESARROLLO" -ForegroundColor Green
    Write-Host ""
    Write-Host "⚠️  IMPORTANTE: Ahora estás trabajando con BD de desarrollo" -ForegroundColor Yellow
    Write-Host "   La base de datos de producción NO se verá afectada" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "📝 Próximos pasos:" -ForegroundColor Cyan
    Write-Host "   1. npx prisma migrate deploy" -ForegroundColor Gray
    Write-Host "   2. npx prisma generate" -ForegroundColor Gray
    Write-Host "   3. npx tsx src/scripts/initialize-price-lists.ts" -ForegroundColor Gray
}
elseif ($Environment -eq "prod") {
    Write-Host "🔒 Cambiando a entorno de PRODUCCIÓN" -ForegroundColor Red
    Write-Host ""
    Write-Host "⚠️  ADVERTENCIA: Estás a punto de cambiar a la BD de PRODUCCIÓN" -ForegroundColor Red
    Write-Host ""
    
    $confirm = Read-Host "¿Estás 100% seguro? Escribe 'SI' para continuar"
    if ($confirm -ne "SI") {
        Write-Host "❌ Cancelado por seguridad" -ForegroundColor Yellow
        exit 0
    }
    
    if (-not (Test-Path ".env.production")) {
        Write-Host "❌ Error: .env.production no existe" -ForegroundColor Red
        Write-Host "   Crea el archivo con la configuración de tu BD de producción" -ForegroundColor Yellow
        exit 1
    }
    
    # Hacer backup de .env.local actual
    if (Test-Path ".env.local") {
        $backupName = ".env.local.backup.$(Get-Date -Format 'yyyyMMddHHmmss')"
        Copy-Item ".env.local" $backupName
        Write-Host "💾 Backup creado: $backupName" -ForegroundColor Gray
    }
    
    Copy-Item ".env.production" ".env.local" -Force
    Write-Host "✅ Cambiado a base de datos de PRODUCCIÓN" -ForegroundColor Green
    Write-Host ""
    Write-Host "⚠️  CUIDADO: Ahora estás trabajando con BD de PRODUCCIÓN" -ForegroundColor Red
    Write-Host ""
}

Write-Host "════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""



