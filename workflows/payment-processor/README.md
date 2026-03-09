# Payment Processor Workflow

EVM log-triggered CRE workflow that processes x402 micropayments automatically.

## Overview

This workflow listens for payment events from the X402PaymentHub contract and processes them automatically:

1. **PaymentCreated**: Validates payment amount and status
2. **PaymentCompleted**: Calculates revenue split and distributes funds
3. **PaymentDisputed**: Pauses processing and notifies administrators
4. **PaymentRefunded**: Updates records and logs refund

## Configuration

See `config.ts` for configuration options:

- `x402PaymentHubAddress` - X402PaymentHub contract address
- `agentRegistryAddress` - AgentRegistry contract address
- `chainSelector` - EVM chain selector
- `minPaymentAmount` - Minimum payment threshold
- `platformAddress` - Platform treasury address
- `operationsAddress` - Operations wallet address

## Trigger

EVM log trigger monitoring X402PaymentHub contract events:

- `PaymentCreated(bytes32,address,address,uint256,address)`
- `PaymentCompleted(bytes32,uint256)`
- `PaymentDisputed(bytes32,string)`
- `PaymentRefunded(bytes32,uint256)`

## Event Processing

### PaymentCreated

- Extracts payment details (ID, amount, payer, payee)
- Verifies amount meets minimum threshold
- Checks payment status is "Escrowed"
- Logs payment creation

### PaymentCompleted

- Fetches agent configuration for revenue split
- Calculates platform fee, creator share, operations share
- Distributes funds to respective addresses
- Emits RevenueDistributed event
- Logs distribution details

### PaymentDisputed

- Pauses payment processing
- Logs dispute details
- Notifies administrators

### PaymentRefunded

- Updates internal records
- Logs refund details

## Revenue Split

Revenue is distributed based on agent configuration:

- Platform fee: 5-10% (configurable)
- Creator share: 70-85% (configurable)
- Operations share: 5-20% (configurable)

Total must equal 100% (10,000 basis points).

## Error Handling

- Retries blockchain calls up to 3 times with exponential backoff
- Handles gas estimation failures with increased gas limit
- Implements reentrancy protection checks
- Logs all errors with payment context

## Deployment

```bash
# Simulate locally
cre workflow simulate workflows/payment-processor --trigger-index 0 --evm-tx-hash 0x...

# Deploy to staging
cre workflow deploy workflows/payment-processor --target staging

# Deploy to production
cre workflow deploy workflows/payment-processor --target production
```

## Monitoring

View execution logs in the CRE UI:

- Workflows → payment-processor → Executions → Select execution → Logs

## Secrets Required

- `WALLET_PRIVATE_KEY` - Private key for contract interactions
