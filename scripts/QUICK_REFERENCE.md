# ⚡ Scripts Quick Reference

One-page cheat sheet - print this!

---

## 🎯 Most Common

```powershell
# First time
.\scripts\start.ps1

# Find problems
.\scripts\check.ps1

# Fix problems
.\scripts\fix.ps1

# Start app
npm run backend  # Terminal 1
npm run dev      # Terminal 2
```

---

## 📦 All Scripts

| Script          | Purpose             |
| --------------- | ------------------- |
| `start.ps1`     | Complete setup      |
| `check.ps1`     | Find problems       |
| `fix.ps1`       | Fix problems        |
| `setup.ps1`     | Install & configure |
| `update.ps1`    | Update imports      |
| `rename.ps1`    | Rename directories  |
| `workflows.ps1` | Test workflows      |

---

## 🚀 Quick Tasks

### First Time

```powershell
.\scripts\start.ps1
# Edit .env
npm run backend
npm run dev
```

### After Git Pull

```powershell
.\scripts\check.ps1
.\scripts\fix.ps1
npm install
```

### Before Commit

```powershell
.\scripts\check.ps1
npm test
```

### Fix Errors

```powershell
.\scripts\check.ps1
.\scripts\fix.ps1
```

---

## 📦 NPM Commands

```bash
# Development
npm run dev              # Frontend
npm run backend          # Backend
npm run build            # Build

# Contracts
npm run compile          # Compile
npm run deploy:sepolia   # Deploy

# Testing
npm test                 # Run tests
```

---

## 🔗 CRE Workflows

```bash
cd workflows/agent-executor
npm install
cre workflow simulate --target staging --enable-logs
```

---

## 🐛 Quick Fixes

### Can't Run Scripts

```powershell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Module Not Found

```powershell
rm -r node_modules
npm install
```

### Port In Use

```powershell
# Windows
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

---

## 📁 Key Files

```
.env                    # Your API keys
hardhat.config.cjs      # Hardhat config
secrets.yaml            # CRE secrets
package.json            # Dependencies
```

---

## 🔑 Environment Variables

```env
# Required in .env
VITE_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
VITE_GEMINI_API_KEY=your_key
VITE_PINATA_API_KEY=your_key
VITE_MOLTBOOK_API_KEY=your_key
```

```yaml
# Required in secrets.yaml
GEMINI_API_KEY: your_key
PINATA_JWT: your_jwt
```

---

## 🆘 Getting Help

1. Run `.\scripts\check.ps1`
2. Read error messages
3. Check [MASTER_INDEX.md](../MASTER_INDEX.md)
4. Search GitHub issues
5. Ask in Discord

---

**Print this page for quick reference!**

**Most used: `.\scripts\start.ps1` 🚀**
