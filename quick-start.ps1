# TotiBase Quick Start Script
# Automates the startup sequence for development

Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "║   🚀 TotiBase Quick Start                                ║" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Check if .env has Reown Project ID
Write-Host "🔍 Checking configuration..." -ForegroundColor Yellow
$envContent = Get-Content .env -Raw
if ($envContent -match "VITE_REOWN_PROJECT_ID=your-reown-project-id-here") {
    Write-Host "❌ ERROR: Reown Project ID not configured!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please follow these steps:" -ForegroundColor Yellow
    Write-Host "1. Visit: https://cloud.reown.com/" -ForegroundColor White
    Write-Host "2. Create a new project" -ForegroundColor White
    Write-Host "3. Copy your Project ID" -ForegroundColor White
    Write-Host "4. Update .env file:" -ForegroundColor White
    Write-Host "   VITE_REOWN_PROJECT_ID=<your-project-id>" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Press any key to continue anyway (wallet connection will fail)..." -ForegroundColor Yellow
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
}
else {
    Write-Host "✅ Reown Project ID configured" -ForegroundColor Green
}

Write-Host ""

# Step 1: Start Redis
Write-Host "📦 Step 1: Starting Redis..." -ForegroundColor Yellow
$redisRunning = docker ps --filter "name=totibase-redis" --format "{{.Names}}" 2>$null
if ($redisRunning -eq "totibase-redis") {
    Write-Host "✅ Redis already running" -ForegroundColor Green
}
else {
    Write-Host "🔄 Starting Redis container..." -ForegroundColor Cyan
    npm run redis:start
    Start-Sleep -Seconds 2

    # Verify Redis started
    $redisRunning = docker ps --filter "name=totibase-redis" --format "{{.Names}}" 2>$null
    if ($redisRunning -eq "totibase-redis") {
        Write-Host "✅ Redis started successfully" -ForegroundColor Green
    }
    else {
        Write-Host "❌ Failed to start Redis" -ForegroundColor Red
        Write-Host "Please install Docker and try again" -ForegroundColor Yellow
        exit 1
    }
}

Write-Host ""

# Step 2: Test Redis Connection
Write-Host "🔍 Step 2: Testing Redis connection..." -ForegroundColor Yellow
$pingResult = docker exec totibase-redis redis-cli PING 2>$null
if ($pingResult -eq "PONG") {
    Write-Host "✅ Redis connection successful" -ForegroundColor Green
}
else {
    Write-Host "❌ Redis connection failed" -ForegroundColor Red
    Write-Host "Please check Redis logs: docker logs totibase-redis" -ForegroundColor Yellow
    exit 1
}

Write-Host ""

# Step 3: Start Backend
Write-Host "🔧 Step 3: Starting Backend Server..." -ForegroundColor Yellow
Write-Host "Opening backend in new window..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run backend"
Start-Sleep -Seconds 3

# Test backend health
Write-Host "🔍 Testing backend health..." -ForegroundColor Cyan
try {
    $response = Invoke-RestMethod -Uri "http://localhost:3001/health" -Method Get -TimeoutSec 5
    if ($response.status -eq "ok") {
        Write-Host "✅ Backend server running" -ForegroundColor Green
        Write-Host "   Redis: $($response.redis.status)" -ForegroundColor White
        Write-Host "   Agents: $($response.stats.agents)" -ForegroundColor White
    }
    else {
        Write-Host "⚠️ Backend running but status: $($response.status)" -ForegroundColor Yellow
    }
}
catch {
    Write-Host "⚠️ Backend may still be starting..." -ForegroundColor Yellow
    Write-Host "   Check the backend window for errors" -ForegroundColor White
}

Write-Host ""

# Step 4: Start Frontend
Write-Host "🎨 Step 4: Starting Frontend..." -ForegroundColor Yellow
Write-Host "Opening frontend in new window..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev"

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║                                                           ║" -ForegroundColor Green
Write-Host "║   ✅ TotiBase Started Successfully!                       ║" -ForegroundColor Green
Write-Host "║                                                           ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "Services Running:" -ForegroundColor Cyan
Write-Host "  • Redis:    docker ps | grep totibase-redis" -ForegroundColor White
Write-Host "  • Backend:  http://localhost:3001" -ForegroundColor White
Write-Host "  • Frontend: http://localhost:5173" -ForegroundColor White
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "  1. Open browser: http://localhost:5173" -ForegroundColor White
Write-Host "  2. Connect your wallet" -ForegroundColor White
Write-Host "  3. Add Tenderly network (use AddNetworkButton)" -ForegroundColor White
Write-Host "  4. Fund wallet if needed (see BACKEND_FIXES_GUIDE.md)" -ForegroundColor White
Write-Host ""
Write-Host "Useful Commands:" -ForegroundColor Cyan
Write-Host "  • Stop Redis:    npm run redis:stop" -ForegroundColor White
Write-Host "  • Redis CLI:     npm run redis:cli" -ForegroundColor White
Write-Host "  • View Guide:    cat BACKEND_FIXES_GUIDE.md" -ForegroundColor White
Write-Host ""
Write-Host "Press any key to exit..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
