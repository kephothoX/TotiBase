#!/usr/bin/env pwsh
# ==========================================================================
# TotiBase Service Management Script
# Consolidated script for managing all TotiBase services
# ==========================================================================

param(
    [Parameter(Position=0)]
    [ValidateSet('start', 'stop', 'restart', 'status', 'test', 'help')]
    [string]$Action = 'help',

    [Parameter(Position=1)]
    [ValidateSet('all', 'redis', 'backend', 'frontend')]
    [string]$Service = 'all'
)

# ==========================================================================
# Helper Functions
# ==========================================================================

function Write-Header {
    param([string]$Title)
    Write-Host ""
    Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
    Write-Host "║                                                           ║" -ForegroundColor Cyan
    Write-Host "║   $($Title.PadRight(55))║" -ForegroundColor Cyan
    Write-Host "║                                                           ║" -ForegroundColor Cyan
    Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
    Write-Host ""
}

function Write-Step {
    param([string]$Message)
    Write-Host "📋 $Message" -ForegroundColor Yellow
}

function Write-Success {
    param([string]$Message)
    Write-Host "✅ $Message" -ForegroundColor Green
}

function Write-Error {
    param([string]$Message)
    Write-Host "❌ $Message" -ForegroundColor Red
}

function Write-Warning {
    param([string]$Message)
    Write-Host "⚠️  $Message" -ForegroundColor Yellow
}

function Write-Info {
    param([string]$Message)
    Write-Host "ℹ️  $Message" -ForegroundColor Cyan
}

# ==========================================================================
# Docker Check
# ==========================================================================

function Test-Docker {
    Write-Step "Checking Docker..."
    try {
        $dockerStatus = docker info 2>&1
        if ($LASTEXITCODE -ne 0) {
            Write-Error "Docker is not running!"
            Write-Info "Start Docker Desktop and try again."
            return $false
        }
        Write-Success "Docker is running"
        return $true
    } catch {
        Write-Error "Docker is not installed or not running!"
        Write-Info "Install Docker Desktop from: https://www.docker.com/products/docker-desktop"
        return $false
    }
}

# ==========================================================================
# Environment Check
# ==========================================================================

function Test-Environment {
    Write-Step "Checking environment variables..."
    node scripts/check-env.js
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Environment check failed!"
        Write-Info "Check your .env file"
        return $false
    }
    Write-Success "Environment variables OK"
    return $true
}

# ==========================================================================
# Redis Management
# ==========================================================================

function Start-RedisService {
    Write-Step "Starting Redis..."

    # Check if container exists
    $redisContainer = docker ps -a --filter "name=totibase-redis" --format "{{.Names}}"

    if ($redisContainer -eq "totibase-redis") {
        # Check if running
        $redisRunning = docker ps --filter "name=totibase-redis" --format "{{.Names}}"

        if ($redisRunning -eq "totibase-redis") {
            Write-Success "Redis is already running"
            return $true
        } else {
            docker start totibase-redis | Out-Null
            if ($LASTEXITCODE -eq 0) {
                Start-Sleep -Seconds 2
                Write-Success "Redis started successfully"
                return $true
            } else {
                Write-Error "Failed to start Redis"
                return $false
            }
        }
    } else {
        docker run -d -p 6379:6379 --name totibase-redis redis:latest | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Start-Sleep -Seconds 2
            Write-Success "Redis created and started successfully"
            return $true
        } else {
            Write-Error "Failed to create Redis container"
            return $false
        }
    }
}

function Stop-RedisService {
    Write-Step "Stopping Redis..."
    $redisRunning = docker ps --filter "name=totibase-redis" --format "{{.Names}}"

    if ($redisRunning -eq "totibase-redis") {
        docker stop totibase-redis | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Success "Redis stopped"
            return $true
        } else {
            Write-Error "Failed to stop Redis"
            return $false
        }
    } else {
        Write-Info "Redis is not running"
        return $true
    }
}

function Get-RedisStatus {
    $redisRunning = docker ps --filter "name=totibase-redis" --format "{{.Names}}"

    if ($redisRunning -eq "totibase-redis") {
        Write-Success "Redis: Running"
        try {
            $ping = docker exec totibase-redis redis-cli ping 2>$null
            if ($ping -eq "PONG") {
                Write-Info "  Status: Healthy (responding to PING)"
                docker exec totibase-redis redis-cli INFO server | Select-String "redis_version" | ForEach-Object {
                    Write-Info "  $_"
                }
            } else {
                Write-Warning "  Status: Running but not responding"
            }
        } catch {
            Write-Warning "  Status: Cannot check health"
        }
    } else {
        Write-Error "Redis: Not running"
    }
}

function Test-RedisService {
    Write-Step "Testing Redis connection..."
    npm run redis:test
    return $LASTEXITCODE -eq 0
}

# ==========================================================================
# Backend Management
# ==========================================================================

function Start-BackendService {
    Write-Step "Starting backend server..."

    # Check environment
    if (-not (Test-Environment)) {
        return $false
    }

    # Check Redis
    if (-not (Start-RedisService)) {
        Write-Error "Cannot start backend without Redis"
        return $false
    }

    Write-Info "Starting backend on port 3001..."
    Write-Info "Press Ctrl+C to stop"
    Write-Host ""

    node backend/server-redis.js
}

function Get-BackendStatus {
    Write-Step "Checking backend status..."
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3001/health" -TimeoutSec 2 -ErrorAction SilentlyContinue
        if ($response.StatusCode -eq 200) {
            Write-Success "Backend: Running on port 3001"
            $health = $response.Content | ConvertFrom-Json
            Write-Info "  Service: $($health.service)"
            Write-Info "  Version: $($health.version)"
            Write-Info "  Status: $($health.status)"
        } else {
            Write-Error "Backend: Not responding correctly"
        }
    } catch {
        Write-Error "Backend: Not running"
    }
}

# ==========================================================================
# Frontend Management
# ==========================================================================

function Start-FrontendService {
    Write-Step "Starting frontend development server..."
    Write-Info "Frontend will be available at http://localhost:3000"
    Write-Info "Press Ctrl+C to stop"
    Write-Host ""

    npm run dev
}

function Get-FrontendStatus {
    Write-Step "Checking frontend status..."
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 2 -ErrorAction SilentlyContinue
        if ($response.StatusCode -eq 200) {
            Write-Success "Frontend: Running on port 3000"
        } else {
            Write-Error "Frontend: Not responding correctly"
        }
    } catch {
        Write-Error "Frontend: Not running"
    }
}

# ==========================================================================
# Main Actions
# ==========================================================================

function Start-Services {
    param([string]$ServiceName)

    Write-Header "Starting TotiBase Services"

    if (-not (Test-Docker)) {
        exit 1
    }

    switch ($ServiceName) {
        'redis' {
            Start-RedisService
        }
        'backend' {
            Start-BackendService
        }
        'frontend' {
            Start-FrontendService
        }
        'all' {
            if (Start-RedisService) {
                Write-Host ""
                Write-Success "All services started!"
                Write-Host ""
                Write-Info "Next steps:"
                Write-Host "  1. Start backend:  npm run backend" -ForegroundColor Cyan
                Write-Host "  2. Start frontend: npm run dev" -ForegroundColor Cyan
                Write-Host ""
            }
        }
    }
}

function Stop-Services {
    param([string]$ServiceName)

    Write-Header "Stopping TotiBase Services"

    switch ($ServiceName) {
        'redis' {
            Stop-RedisService
        }
        'backend' {
            Write-Info "Stop backend by pressing Ctrl+C in its terminal"
        }
        'frontend' {
            Write-Info "Stop frontend by pressing Ctrl+C in its terminal"
        }
        'all' {
            Stop-RedisService
            Write-Info "Stop backend and frontend by pressing Ctrl+C in their terminals"
        }
    }
}

function Restart-Services {
    param([string]$ServiceName)

    Write-Header "Restarting TotiBase Services"

    Stop-Services -ServiceName $ServiceName
    Start-Sleep -Seconds 2
    Start-Services -ServiceName $ServiceName
}

function Get-ServicesStatus {
    Write-Header "TotiBase Services Status"

    Get-RedisStatus
    Write-Host ""
    Get-BackendStatus
    Write-Host ""
    Get-FrontendStatus
    Write-Host ""
}

function Test-Services {
    Write-Header "Testing TotiBase Services"

    $allPassed = $true

    # Test Redis
    if (-not (Test-RedisService)) {
        $allPassed = $false
    }

    Write-Host ""

    # Test World ID
    Write-Step "Testing World ID integration..."
    npm run worldid:test
    if ($LASTEXITCODE -ne 0) {
        $allPassed = $false
    }

    Write-Host ""

    if ($allPassed) {
        Write-Success "All tests passed!"
    } else {
        Write-Error "Some tests failed"
        exit 1
    }
}

function Show-Help {
    Write-Header "TotiBase Service Management"

    Write-Host "Usage: .\manage-services.ps1 <action> [service]" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Actions:" -ForegroundColor Yellow
    Write-Host "  start    - Start services" -ForegroundColor White
    Write-Host "  stop     - Stop services" -ForegroundColor White
    Write-Host "  restart  - Restart services" -ForegroundColor White
    Write-Host "  status   - Check service status" -ForegroundColor White
    Write-Host "  test     - Run service tests" -ForegroundColor White
    Write-Host "  help     - Show this help message" -ForegroundColor White
    Write-Host ""
    Write-Host "Services:" -ForegroundColor Yellow
    Write-Host "  all      - All services (default)" -ForegroundColor White
    Write-Host "  redis    - Redis database" -ForegroundColor White
    Write-Host "  backend  - Backend API server" -ForegroundColor White
    Write-Host "  frontend - Frontend development server" -ForegroundColor White
    Write-Host ""
    Write-Host "Examples:" -ForegroundColor Yellow
    Write-Host "  .\manage-services.ps1 start all" -ForegroundColor Cyan
    Write-Host "  .\manage-services.ps1 start redis" -ForegroundColor Cyan
    Write-Host "  .\manage-services.ps1 start backend" -ForegroundColor Cyan
    Write-Host "  .\manage-services.ps1 status" -ForegroundColor Cyan
    Write-Host "  .\manage-services.ps1 test" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Quick Commands:" -ForegroundColor Yellow
    Write-Host "  npm run services         - Start all services" -ForegroundColor Cyan
    Write-Host "  npm run backend:start    - Start backend with checks" -ForegroundColor Cyan
    Write-Host "  npm run redis:start      - Start Redis only" -ForegroundColor Cyan
    Write-Host "  npm run dev              - Start frontend only" -ForegroundColor Cyan
    Write-Host ""
}

# ==========================================================================
# Main Entry Point
# ==========================================================================

switch ($Action) {
    'start' {
        Start-Services -ServiceName $Service
    }
    'stop' {
        Stop-Services -ServiceName $Service
    }
    'restart' {
        Restart-Services -ServiceName $Service
    }
    'status' {
        Get-ServicesStatus
    }
    'test' {
        Test-Services
    }
    'help' {
        Show-Help
    }
    default {
        Show-Help
    }
}
