# Balance Checker Workflow

## Overview

Chainlink CRE workflow that verifies wallet has sufficient balance before allowing operations like agent creation or hiring.

## Purpose

- Prevents failed transactions due to insufficient balance
- Provides clear feedback to users about balance requirements
- Records all balance checks on-chain for audit trail
- Integrates with TotiBase backend for seamless UX

## Workflow Steps

### 1. Fetch Balance

- Gets current wallet balance from blockchain
- Uses Chainlink Functions to query balance
- Falls back to provided balance if available

### 2. Get Requirements

- Determines minimum balance required for action
- Requirements:
  - `create_agent`: 0.01 ETH
  - `hire_agent`: 0.005 ETH
  - `verify_wallet`: 0.001 ETH

### 3. Check Sufficient

- Compares current balance vs required
- Calculates shortfall if insufficient
- Returns detailed comparison data

### 4. Record Verification

- Records verification on-chain via BalanceVerifier contract
- Only records if balance is sufficient
- Stores workflow ID, balances, and timestamp

### 5. Emit Event

- Emits `BalanceVerified` event
- Includes all verification details
- Used for monitoring and notifications

## Inputs

| Name              | Type    | Required | Description                                                        |
| ----------------- | ------- | -------- | ------------------------------------------------------------------ |
| `wallet_address`  | address | Yes      | Wallet to check                                                    |
| `action_type`     | string  | Yes      | Action requiring balance (create_agent, hire_agent, verify_wallet) |
| `current_balance` | uint256 | No       | Current balance in wei (fetched if not provided)                   |
| `chain_id`        | uint256 | No       | Chain ID (default: 1)                                              |

## Outputs

| Name               | Description                           |
| ------------------ | ------------------------------------- |
| `verified`         | Whether balance is sufficient         |
| `current_balance`  | Current wallet balance in wei         |
| `required_balance` | Required balance in wei               |
| `shortfall`        | Amount short in wei (0 if sufficient) |
| `tx_hash`          | Transaction hash of on-chain record   |
| `block_number`     | Block number of verification          |

## Smart Contract

### BalanceVerifier.sol

Stores balance verification records on-chain.

**Key Functions:**

- `recordVerification()` - Record a balance check
- `getVerification()` - Get verification by workflow ID
- `getWalletVerifications()` - Get all verifications for wallet
- `hasSufficientBalance()` - Check if wallet has sufficient balance
- `updateRequirement()` - Update balance requirements (owner only)

**Events:**

- `BalanceVerified` - Emitted when balance is verified
- `RequirementUpdated` - Emitted when requirements change
- `WorkflowAuthorized` - Emitted when workflow authorization changes

## Integration

### Backend Integration

```javascript
import balanceChecker from "./balance-checker.js";

// Check balance before agent creation
const result = await balanceChecker.checkBalanceViaCRE(walletAddress, "create_agent", currentBalance, redisClient);

if (!result.success) {
  return res.status(402).json({
    error: result.error,
    requiredBalance: result.requiredBalance,
    currentBalance: result.currentBalance,
    shortfall: result.shortfall,
  });
}
```

### Frontend Integration

```typescript
// Get wallet balance
const web3 = walletService.getWeb3();
const balanceWei = await web3.eth.getBalance(address);
const balance = parseFloat(web3.utils.fromWei(balanceWei, "ether"));

// Send with request
const response = await fetch("/api/agents", {
  method: "POST",
  body: JSON.stringify({
    ...agentData,
    walletBalance: balance,
  }),
});

// Handle insufficient balance
if (response.status === 402) {
  const error = await response.json();
  toast.error(`Insufficient balance! Required: ${error.requiredBalance} ETH, ` + `Current: ${error.currentBalance} ETH`);
}
```

## Deployment

### 1. Deploy Smart Contract

```bash
cd workflows/balance-checker
npx hardhat run scripts/deploy.js --network sepolia
```

### 2. Configure Workflow

```bash
# Set environment variables
export WORKFLOW_SIGNER_ADDRESS=0x...
export NOTIFICATION_WEBHOOK_URL=https://...

# Deploy workflow to Chainlink CRE
chainlink cre deploy workflow.yaml
```

### 3. Authorize Workflow

```bash
# Authorize workflow in contract
npx hardhat run scripts/authorize-workflow.js --network sepolia
```

## Monitoring

### Metrics

- `balance_checks_total` - Total balance checks by action type
- `balance_check_duration` - Time taken for checks
- `insufficient_balance_count` - Count of insufficient balance cases

### Alerts

- Webhook notification when balance is insufficient
- Logs all verification attempts
- Tracks nullifier reuse attempts

## Testing

### Unit Tests

```bash
cd workflows/balance-checker
npx hardhat test
```

### Integration Tests

```bash
# Test with backend
npm run test:integration

# Test workflow execution
chainlink cre test workflow.yaml --input test-input.json
```

## Error Handling

### Fetch Balance Failure

- Retries up to 3 times with exponential backoff
- Falls back to provided balance if fetch fails

### Record Verification Failure

- Logs error but continues workflow
- Verification still completes even if on-chain record fails

## Security

### Authorization

- Only authorized workflows can record verifications
- Owner can add/remove authorized workflows
- Workflow signer address required

### Rate Limiting

- Max 100 requests per hour per wallet
- Prevents spam and abuse

## Cost Estimation

### Gas Costs

- Balance fetch: ~21,000 gas
- Record verification: ~50,000 gas
- Total: ~71,000 gas (~$2-5 depending on gas price)

### Optimization

- Batch multiple checks when possible
- Cache balance for short periods
- Use off-chain verification with on-chain recording

## Future Enhancements

1. **Multi-Chain Support** - Check balances across multiple chains
2. **Token Balance Checks** - Support ERC-20 token balances
3. **Dynamic Requirements** - Adjust requirements based on gas prices
4. **Balance Predictions** - Predict future balance needs
5. **Auto Top-Up** - Integrate with payment providers for auto top-up

## References

- [Chainlink CRE Documentation](https://docs.chain.link/chainlink-automation/guides/cre)
- [Balance Checker Backend](../../backend/balance-checker.js)
- [Smart Contract](./BalanceVerifier.sol)
- [Test Cases](./test/BalanceVerifier.test.js)
