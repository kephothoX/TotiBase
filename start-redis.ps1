# Quick Start Redis Script
# Run this to start Redis and test the connection

Write-Host "`n🚀 Starting Redis for TotiBase`n" -ForegroundColor Cyan

# Check if container already exists
$existing = docker ps -a --filter "name=totibase-redis" --format "{{.Names}}"

if ($existing -eq "totibase-redis") {
    Write-Host "📦 Redis container exists. Starting it..." -ForegroundColor Yellow
    docker start totibase-redis
} else {
    Write-Host "📦 Creating new Redis container..." -ForegroundColor Yellow
    docker run -d -p 6379:6379 --name totibase-redis redis:latest
}

# Wait for Redis to start
Start-Sleep -Seconds 2

# Test connection
Write-Host "`n🧪 Testing Redis connection..." -ForegroundColor Yellow
$pingResult = docker exec totibase-redis redis-cli ping 2>$null

if ($pingResult -eq "PONG") {
    Write-Host "✅ Redis is running!" -ForegroundColor Green

    Write-Host "`n📊 Redis Info:" -ForegroundColor Cyan
    docker exec totibase-redis redis-cli INFO server | Select-String "redis_version"

    Write-Host "`n✅ Redis is ready!" -ForegroundColor Green
    Write-Host "`nNext steps:" -ForegroundColor Cyan
    Write-Host "  1. Test Redis:    npm run redis:test" -ForegroundColor White
    Write-Host "  2. Start backend: npm run backend:redis" -ForegroundColor White
    Write-Host "  3. Start frontend: npm run dev`n" -ForegroundColor White
} else {
    Write-Host "❌ Redis is not responding" -ForegroundColor Red
    Write-Host "`nCheck logs:" -ForegroundColor Yellow
    Write-Host "  docker logs totibase-redis`n" -ForegroundColor White
}
