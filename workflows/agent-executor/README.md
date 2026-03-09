n# Agent Executor Workflow

HTTP-triggered CRE workflow that executes AI agent tasks using Gemini AI.

## Overview

This workflow handles agent task execution requests via HTTP triggers. When a task request is received, it:

1. Validates the request payload and JWT authentication
2. Fetches agent configuration from AgentRegistry contract
3. Calls Gemini AI API with the agent's system prompt and task input
4. Stores the result on IPFS
5. Records task completion in AgentRegistry
6. Releases payment via X402PaymentHub

## Configuration

See `config.ts` for configuration options:

- `authorizedEVMAddress` - EVM address authorized to trigger the workflow
- `geminiApiEndpoint` - Gemini AI API endpoint
- `ipfsGateway` - IPFS gateway URL
- `agentRegistryAddress` - AgentRegistry contract address
- `x402PaymentHubAddress` - X402PaymentHub contract address
- `chainSelector` - EVM chain selector

## Trigger

HTTP trigger with JWT authentication. Authorized keys are configured in `workflow.yaml`.

## Request Payload

```json
{
  "agentId": "0x...",
  "taskInput": "Task description",
  "paymentId": "0x...",
  "userId": "user-123"
}
```

## Response

```json
{
  "success": true,
  "result": "AI-generated response",
  "ipfsUri": "ipfs://Qm...",
  "executionTime": 1234
}
```

## Error Handling

- Retries Gemini API calls up to 3 times with exponential backoff (1s, 2s, 4s)
- Refunds payment on permanent failures
- Returns appropriate HTTP status codes (200, 400, 500)

## Deployment

```bash
# Simulate locally
cre workflow simulate workflows/agent-executor --trigger-index 0 --http-payload '{"agentId":"0x...","taskInput":"test","paymentId":"0x...","userId":"user-1"}'

# Deploy to staging
cre workflow deploy workflows/agent-executor --target staging

# Deploy to production
cre workflow deploy workflows/agent-executor --target production
```

## Monitoring

View execution logs in the CRE UI:

- Workflows → agent-executor → Executions → Select execution → Logs

## Secrets Required

- `GEMINI_API_KEY` - Gemini AI API key
- `WALLET_PRIVATE_KEY` - Private key for contract interactions
