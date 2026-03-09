# 🛠️ Scripts - Quick Reference

Simple, human-friendly scripts for managing TOTIBASE.

---

## 🎯 Main Scripts

| Script          | What it does        | Usage                     |
| --------------- | ------------------- | ------------------------- |
| `start.ps1`     | Complete setup      | `.\scripts\start.ps1`     |
| `check.ps1`     | Find problems       | `.\scripts\check.ps1`     |
| `fix.ps1`       | Fix problems        | `.\scripts\fix.ps1`       |
| `setup.ps1`     | Install & configure | `.\scripts\setup.ps1`     |
| `update.ps1`    | Update imports      | `.\scripts\update.ps1`    |
| `rename.ps1`    | Rename directories  | `.\scripts\rename.ps1`    |
| `workflows.ps1` | Test workflows      | `.\scripts\workflows.ps1` |

---

## 🚀 Quick Commands

```powershell
# First time? Start here
.\scripts\start.ps1

# Something broken?
.\scripts\check.ps1
.\scripts\fix.ps1

# Need to update paths?
.\scripts\update.ps1 -OldPath "old" -NewPath "new"
```

---

## 📖 Detailed Usage

### `start.ps1` - Complete Setup

Does everything to get you started.

```powershell
.\scripts\start.ps1
```

**What it does:**

- ✅ Checks your environment
- ✅ Installs dependencies
- ✅ Fixes import issues
- ✅ Sets up configuration
- ✅ Compiles TypeScript

**Options:**

```powershell
.\scripts\start.ps1 -SkipValidation
.\scripts\start.ps1 -SkipDependencies
.\scripts\start.ps1 -SkipImportFix
```

---

### `check.ps1` - Find Problems

Scans for issues without changing anything.

```powershell
.\scripts\check.ps1
```

**Finds:**

- ❌ Wrong imports
- ❌ Missing files
- ❌ Config issues
- ⚠️ Warnings

---

### `fix.ps1` - Fix Problems

Automatically fixes known issues.

```powershell
.\scripts\fix.ps1
```

**Fixes:**

- Import names
- File references
- Config paths
- Test files

Safe to run multiple times!

---

### `setup.ps1` - Install & Configure

Sets up the project from scratch.

```powershell
.\scripts\setup.ps1
```

Similar to `start.ps1` but more focused on installation.

---

### `update.ps1` - Update Imports

Advanced tool for custom path updates.

```powershell
# Use predefined mappings
.\scripts\update.ps1

# Custom update
.\scripts\update.ps1 -OldPath "old-name" -NewPath "new-name"

# Preview changes (don't apply)
.\scripts\update.ps1 -DryRun

# Show details
.\scripts\update.ps1 -Verbose
```

---

### `rename.ps1` - Rename Directories

Renames directories and updates all references.

```powershell
.\scripts\rename.ps1
```

Example: Renamed `src/` to `frontend/`

---

### `workflows.ps1` / `workflows.sh` - Workflow Orchestrator (NEW)

**Unified interface for managing all CRE workflows.**

```powershell
# PowerShell
.\scripts\workflows.ps1 validate    # Validate all configurations
.\scripts\workflows.ps1 test        # Test all workflows
.\scripts\workflows.ps1 run <name>  # Run specific workflow
.\scripts\workflows.ps1 run-all     # Run all workflows

# Bash
./scripts/workflows.sh validate
./scripts/workflows.sh test
./scripts/workflows.sh run agent-executor
./scripts/workflows.sh run-all
```

**What it does:**

- ✅ Validates workflow configurations
- ✅ Checks required files and secrets
- ✅ Runs automated tests
- ✅ Executes workflows interactively
- ✅ Batch execution of all workflows
- ✅ Comprehensive error reporting

**Available Workflows:**

- `agent-executor` - HTTP-triggered AI agent executor
- `payment-processor` - EVM log-triggered payment processor
- `reputation-updater` - Cron-triggered reputation updater

**Documentation:** See [WORKFLOW_ORCHESTRATOR.md](../WORKFLOW_ORCHESTRATOR.md)

---

## ⚙️ CRE Workflow Commands

### Quick Workflow Testing

```powershell
# Test all workflows
.\scripts\workflows.ps1

# Test specific workflow
.\scripts\workflows.ps1 -Workflow agent-executor

# View workflow logs
.\scripts\workflows.ps1 -Logs -Workflow agent-executor
```

### Manual CRE Commands

```bash
# Install CRE CLI (if not installed)
npm install -g @chainlink/cre-cli

# Simulate workflow
cd workflows/agent-executor
cre workflow simulate --target staging --enable-logs

# Deploy workflow
cre workflow deploy --target staging

# View logs
cre workflow logs --workflow-name agent-executor-staging --limit 100

# List all workflows
cre workflow list
```

### Workflow Configuration

```powershell
# Edit staging config
code workflows/agent-executor/config.staging.json

# Edit production config
code workflows/agent-executor/config.production.json

# Edit secrets
code secrets.yaml
```

See [workflows/QUICK_START.md](../workflows/QUICK_START.md) for detailed workflow documentation.

---

## 🎯 Common Tasks

### First Time Setup

```powershell
.\scripts\start.ps1
# Edit .env with your keys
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
npm run build
```

### Fix Errors

```powershell
.\scripts\check.ps1  # Find issues
.\scripts\fix.ps1    # Fix them
```

### Validate & Test Workflows

```powershell
# Validate all workflow configurations
.\scripts\workflows.ps1 validate

# Test all workflows
.\scripts\workflows.ps1 test

# Run specific workflow
.\scripts\workflows.ps1 run agent-executor

# Run all workflows
.\scripts\workflows.ps1 run-all
```

### Deploy Workflows

```bash
# Deploy to staging
cre workflow deploy workflows/agent-executor --target staging

# Deploy to production
cre workflow deploy workflows/agent-executor --target production
```

---

## 🐛 Troubleshooting

### Can't Run Scripts?

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Module Not Found?

```powershell
Remove-Item -Recurse -Force node_modules
npm install
```

### Import Errors?

```powershell
.\scripts\check.ps1
.\scripts\fix.ps1
```

---

## 📚 More Help

- [Quick Reference](./QUICK_REFERENCE.md) - One-page cheat sheet
- [Master Index](../MASTER_INDEX.md) - All documentation
- [Start Here](../START_HERE.md) - Quick start guide

---

**Most used: `.\scripts\start.ps1` 🚀**
