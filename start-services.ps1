# Start TotiBase Services
# This script starts Redis and the backend server

Write-Host ""
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "║   🚀 Starting TotiBase Services                          ║" -ForegroundColor Cyan
Write-Host "║                                                           ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Step 1: Check if Docker is running
Write-Host "📋 Step 1: Checking Docker..." -ForegroundColor Yellow
try {
    $dockerStatus = docker info 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Docker is not running!" -ForegroundColor Red
        Write-Host "   Start Docker Desktop and try again." -ForegroundColor Red
        exit 1
    }
    Write-Host "✅ Docker is running" -ForegroundColor Green
} catch {
    Write-Host "❌ Docker is not installed or not running!" -ForegroundColor Red
    Write-Host "   Install Docker Desktop from: https://www.docker.com/products/docker-desktop" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Step 2: Check if Redis container exists
Write-Host "📋 Step 2: Checking Redis container..." -ForegroundColor Yellow
$redisContainer = docker ps -a --filter "name=totibase-redis" --format "{{.Names}}"

if ($redisContainer -eq "totibase-redis") {
    Write-Host "✅ Redis container exists" -ForegroundColor Green

    # Check if it's running
    $redisRunning = docker ps --filter "name=totibase-redis" --format "{{.Names}}"

    if ($redisRunning -eq "totibase-redis") {
        Write-Host "✅ Redis is already running" -ForegroundColor Green
    } else {
        Write-Host "⏳ Starting Redis container..." -ForegroundColor Yellow
        docker start totibase-redis
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Redis started successfully" -ForegroundColor Green
        } else {
            Write-Host "❌ Failed to start Redis" -ForegroundColor Red
            exit 1
        }
    }
} else {
    Write-Host "⏳ Creating and starting Redis container..." -ForegroundColor Yellow
    docker run -d -p 6379:6379 --name totibase-redis redis:latest
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Redis created and started successfully" -ForegroundColor Green
    } else {
        Write-Host "❌ Failed to create Redis container" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""

# Step 3: Wait for Redis to be ready
Write-Host "📋 Step 3: Waiting for Redis to be ready..." -ForegroundColor Yellow
Start-Sleep -Seconds 2

# Test Redis connection
try {
    docker exec totibase-redis redis-cli ping | Out-Null
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Redis is ready and accepting connections" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Redis started but not responding yet, waiting..." -ForegroundColor Yellow
        Start-Sleep -Seconds 3
        docker exec totibase-redis redis-cli ping | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Redis is now ready" -ForegroundColor Green
        } else {
            Write-Host "❌ Redis is not responding" -ForegroundColor Red
            exit 1
        }
    }
} catch {
    Write-Host "❌ Failed to connect to Redis" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Step 4: Show Redis info
Write-Host "📋 Step 4: Redis Information" -ForegroundColor Yellow
Write-Host "   Host: localhost" -ForegroundColor Cyan
Write-Host "   Port: 6379" -ForegroundColor Cyan
Write-Host "   Container: totibase-redis" -ForegroundColor Cyan

Write-Host ""

# Step 5: Instructions
Write-Host "╔═══════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║                                                           ║" -ForegroundColor Green
Write-Host "║   ✅ Redis is Running!                                    ║" -ForegroundColor Green
Write-Host "║                                                           ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Start the backend:  npm run backend" -ForegroundColor Cyan
Write-Host "2. Start the frontend: npm run dev" -ForegroundColor Cyan
Write-Host ""
Write-Host "Useful Commands:" -ForegroundColor Yellow
Write-Host "• Stop Redis:    docker stop totibase-redis" -ForegroundColor Cyan
Write-Host "• Start Redis:   docker start totibase-redis" -ForegroundColor Cyan
Write-Host "• Redis CLI:     docker exec -it totibase-redis redis-cli" -ForegroundColor Cyan
Write-Host "• View logs:     docker logs totibase-redis" -ForegroundColor Cyan
Write-Host ""
