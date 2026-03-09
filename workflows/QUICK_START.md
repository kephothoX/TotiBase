# 🚀 CRE Workflows - Quick Start

Fast guide to testing and deploying TOTIBASE CRE workflows.

---

## ⚡ Quick Commands

```bash
# Install CRE CLI (if not installed)
npm install -g @chainlink/cre-cli

# Test all workflows
cd workflows/agent-executor && npm install && cre workflow simulate --target staging --enable-logs
cd ../payment-processor && npm install && cre workflow simulate --target staging --enable-logs
cd ../reputation-updater && npm install && cre workflow simulate --target staging --enable-logs

# Deploy to staging
cd workflows/agent-executor && cre workflow deploy --target staging
cd ../payment-processor && cre workflow deploy --target staging
cd ../reputation-updater && cre workflow deploy --target staging
```

---

## 📦 Workflows Overview

### 1. agent-executor

**Type:** HTTP-triggered  
**Purpose:** Execute AI agent tasks using Gemini AI  
**Trigger:** HTTP POST request

```bash
cd workflows/agent-executor
npm install
cre workflow simulate --target staging --enable-logs \
  --payload '{
    "agentId": "test-123",
    "taskInput": "Analyze this data",
    "paymentId": "pay-456"
  }'
```

---

### 2. payment-processor

**Type:** EVM log-triggered  
**Purpose:** Process x402 micropayments  
**Trigger:** PaymentCreated, PaymentCompleted events

```bash
cd workflows/payment-processor
npm install
cre workflow simulate --target staging --enable-logs
```

---

### 3. reputation-updater

**Type:** Cron-triggered  
**Purpose:** Update agent reputation scores daily  
**Trigger:** Daily at midnight UTC

```bash
cd workflows/reputation-updater
npm install
cre workflow simulate --target staging --enable-logs
```

---

## 🔧 Setup Steps

### 1. Install Dependencies

```bash
# Install for all workflows
for dir in agent-executor payment-processor reputation-updater; do
  cd workflows/$dir
  npm install
  cd ../..
done
```

### 2. Configure Secrets

Create `secrets.yaml` in project root:

```yaml
# For agent-executor
GEMINI_API_KEY: "your_gemini_api_key_here"
PINATA_JWT: "your_pinata_jwt_token_here"
```

### 3. Update Config Files

Edit config files with your contract addresses:

```bash
# Edit staging configs
code workflows/agent-executor/config.staging.json
code workflows/payment-processor/config.staging.json
code workflows/reputation-updater/config.staging.json
```

Replace placeholder addresses:

- `agentRegistryAddress`
- `x402PaymentHubAddress`
- `platformAddress`
- `operationsAddress`

---

## 🧪 Testing

### Simulate Locally

```bash
# Test agent-executor with custom payload
cd workflows/agent-executor
cre workflow simulate \
  --target staging \
  --enable-logs \
  --payload '{
    "agentId": "agent-001",
    "taskInput": "What is the weather today?",
    "paymentId": "payment-123",
    "userId": "user-456"
  }'

# Test payment-processor
cd ../payment-processor
cre workflow simulate --target staging --enable-logs

# Test reputation-updater
cd ../reputation-updater
cre workflow simulate --target staging --enable-logs
```

### Check Logs

```bash
# View recent logs
cre workflow logs --workflow-name agent-executor-staging --limit 50
cre workflow logs --workflow-name payment-processor-staging --limit 50
cre workflow logs --workflow-name reputation-updater-staging --limit 50
```

---

## 🚀 Deployment

### Deploy to Staging

```bash
# Deploy each workflow
cd workflows/agent-executor
cre workflow deploy --target staging

cd ../payment-processor
cre workflow deploy --target staging

cd ../reputation-updater
cre workflow deploy --target staging
```

### Deploy to Production

```bash
# Update production configs first!
code workflows/*/config.production.json

# Then deploy
cd workflows/agent-executor
cre workflow deploy --target production

cd ../payment-processor
cre workflow deploy --target production

cd ../reputation-updater
cre workflow deploy --target production
```

---

## 📊 Monitoring

### View Workflow Status

```bash
# List all workflows
cre workflow list

# Get workflow details
cre workflow get --workflow-name agent-executor-staging
cre workflow get --workflow-name payment-processor-staging
cre workflow get --workflow-name reputation-updater-staging
```

### View Execution Logs

```bash
# Recent logs
cre workflow logs --workflow-name agent-executor-staging --limit 100

# Follow logs in real-time
cre workflow logs --workflow-name agent-executor-staging --follow

# Filter by time
cre workflow logs --workflow-name agent-executor-staging --since 1h
```

---

## 🐛 Troubleshooting

### Simulation Fails

```bash
# Check config is valid
cat workflows/agent-executor/config.staging.json | jq

# Verify secrets exist
cat secrets.yaml

# Check CRE CLI version
cre --version

# Update CRE CLI
npm install -g @chainlink/cre-cli@latest
```

### Deployment Fails

```bash
# Verify you're authenticated
cre auth status

# Login if needed
cre auth login

# Check workflow syntax
cre workflow validate --target staging
```

### Runtime Errors

```bash
# View detailed logs
cre workflow logs --workflow-name agent-executor-staging --limit 500

# Check workflow status
cre workflow get --workflow-name agent-executor-staging

# Redeploy if needed
cre workflow deploy --target staging --force
```

---

## 📝 Configuration Reference

### agent-executor Config

```json
{
  "authorizedEVMAddress": "0x...",
  "geminiApiEndpoint": "https://generativelanguage.googleapis.com/v1beta",
  "geminiModel": "gemini-2.5-flash",
  "ipfsGateway": "https://gateway.pinata.cloud",
  "agentRegistryAddress": "0x...",
  "x402PaymentHubAddress": "0x...",
  "chainSelectorName": "ethereum-sepolia-testnet",
  "maxExecutionTime": 30,
  "geminiTimeout": 30
}
```

### payment-processor Config

```json
{
  "x402PaymentHubAddress": "0x...",
  "agentRegistryAddress": "0x...",
  "chainSelector": "ethereum-sepolia-testnet",
  "minPaymentAmount": "1000000000000000",
  "platformAddress": "0x...",
  "operationsAddress": "0x...",
  "maxRetries": 3,
  "gasLimitMultiplier": 1.2
}
```

### reputation-updater Config

```json
{
  "agentRegistryAddress": "0x...",
  "chainSelector": "ethereum-sepolia-testnet",
  "schedule": "0 0 * * *",
  "successRateWeight": 0.7,
  "previousScoreWeight": 0.3,
  "lowPerformanceThreshold": 50,
  "batchSize": 100,
  "maxExecutionTime": 300
}
```

---

## 🔗 Resources

- [CRE Documentation](https://docs.chain.link/chainlink-functions)
- [CRE Templates](https://docs.chain.link/cre-templates)
- [Workflow Configuration](https://docs.chain.link/cre/guides/workflow/workflow-configuration)
- [WORKFLOW_COMPLIANCE_COMPLETE.md](./WORKFLOW_COMPLIANCE_COMPLETE.md) - Full compliance details

---

## ✅ Checklist

Before deploying to production:

- [ ] All workflows simulate successfully
- [ ] Contract addresses updated in production configs
- [ ] Secrets configured (GEMINI_API_KEY, PINATA_JWT)
- [ ] Staging deployment tested
- [ ] Logs reviewed for errors
- [ ] Gas limits optimized
- [ ] Error handling verified
- [ ] Monitoring set up

---

**Need help?** See [WORKFLOW_COMPLIANCE_COMPLETE.md](./WORKFLOW_COMPLIANCE_COMPLETE.md) for detailed documentation.
