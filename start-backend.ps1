#!/usr/bin/env pwsh
# Start Backend with Environment Check

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "║   🚀 Starting TotiBase Backend                           ║" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Check environment variables
Write-Host "🔍 Checking environment variables..." -ForegroundColor Yellow
node scripts/check-env.js

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "❌ Environment check failed!" -ForegroundColor Red
    Write-Host "   Check your .env file" -ForegroundColor Red
    Write-Host ""
    exit 1
}

Write-Host ""
Write-Host "✅ Environment variables OK" -ForegroundColor Green
Write-Host ""

# Check if Redis is running
Write-Host "🔍 Checking Redis..." -ForegroundColor Yellow
$redisRunning = docker ps --filter "name=totibase-redis" --filter "status=running" --format "{{.Names}}"

if (-not $redisRunning) {
    Write-Host "⚠️  Redis not running, starting it..." -ForegroundColor Yellow
    npm run redis:start
    Start-Sleep -Seconds 2
} else {
    Write-Host "✅ Redis is running" -ForegroundColor Green
}

Write-Host ""
Write-Host "🚀 Starting backend server..." -ForegroundColor Cyan
Write-Host ""

# Start backend
node backend/server-redis.js
