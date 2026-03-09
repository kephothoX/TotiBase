# World ID On-Chain Verifier Workflow

## Overview

Chainlink CRE workflow that verifies World ID proofs on-chain and records verification in the agent registry.

## Purpose

- Verify World ID proofs using World ID smart contracts
- Prevent nullifier reuse (double verification)
- Record verification on-chain for transparency
- Update agent metadata with verification status
- Provide audit trail for all verifications

## Workflow Steps

### 1. Validate Proof Format

- Validates nullifier hash format (32 bytes hex)
- Validates merkle root format (32 bytes hex)
- Ensures proof is not empty
- Fails fast if format is invalid

### 2. Check Nullifier Usage

- Queries World ID contract for nullifier
- Checks if nullifier has been used before
- Prevents double verification attacks
- Fails if nullifier already used

### 3. Verify World ID Proof

- Calls World ID Router contract
- Verifies zero-knowledge proof
- Validates merkle root and nullifier
- Records gas used and transaction details

### 4. Record Agent Verification

- Updates AgentRegistry contract
- Links World ID to agent
- Stores verification level (orb/device)
- Records workflow ID and tx hash

### 5. Update Agent Metadata

- Calls TotiBase API
- Updates agent's verification status
- Stores verification details
- Triggers UI updates

### 6. Emit Verification Event

- Emits `WorldIDVerified` event
- Includes all verification details
- Used for monitoring and indexing

### 7. Send Notification

- Webhook notification on success
- Alerts on verification failure
- High priority for nullifier reuse

## Inputs

| Name                 | Type    | Required | Description                                     |
| -------------------- | ------- | -------- | ----------------------------------------------- |
| `agent_id`           | string  | Yes      | Agent ID to verify                              |
| `nullifier_hash`     | bytes32 | Yes      | World ID nullifier hash                         |
| `merkle_root`        | bytes32 | Yes      | World ID merkle root                            |
| `proof`              | bytes   | Yes      | Zero-knowledge proof                            |
| `verification_level` | string  | Yes      | Verification level (orb/device)                 |
| `action`             | string  | No       | Action identifier (default: agent-verification) |
| `signal`             | string  | No       | Optional signal for verification                |

## Outputs

| Name                 | Description                         |
| -------------------- | ----------------------------------- |
| `verified`           | Whether proof was verified          |
| `nullifier_hash`     | World ID nullifier hash             |
| `verification_level` | Verification level (orb/device)     |
| `tx_hash`            | Transaction hash of verification    |
| `block_number`       | Block number of verification        |
| `gas_used`           | Gas used for verification           |
| `registry_tx_hash`   | Transaction hash of registry update |
| `workflow_id`        | Workflow execution ID               |

## Smart Contracts

### World ID Router

Official World ID contract for proof verification.

**Functions Used:**

- `verifyProof()` - Verify zero-knowledge proof
- `nullifierHashes()` - Check if nullifier used

### Agent Registry

TotiBase contract for storing agent verifications.

**Functions Used:**

- `setWorldIDVerification()` - Record verification for agent

## Integration

### Backend Integration

```javascript
// Trigger World ID verification workflow
app.post("/api/agents/:id/verify-worldid-onchain", async (req, res) => {
  const { nullifierHash, merkleRoot, proof, verificationLevel } = req.body;

  // Create CRE workflow
  const workflowId = await creService.triggerWorkflow("worldid-onchain-verifier", {
    agent_id: req.params.id,
    nullifier_hash: nullifierHash,
    merkle_root: merkleRoot,
    proof: proof,
    verification_level: verificationLevel,
  });

  res.json({
    success: true,
    workflowId,
    message: "World ID verification initiated",
  });
});
```

### Frontend Integration

```typescript
// Verify agent's World ID
const verifyWorldID = async (agentId: string, proof: WorldIDProof) => {
  const response = await fetch(`/api/agents/${agentId}/verify-worldid-onchain`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nullifierHash: proof.nullifier_hash,
      merkleRoot: proof.merkle_root,
      proof: proof.proof,
      verificationLevel: proof.verification_level,
    }),
  });

  const result = await response.json();

  if (result.success) {
    toast.success(`World ID verified on-chain! Workflow: ${result.workflowId}`);
  }
};
```

## Deployment

### 1. Deploy to Testnet First

```bash
cd workflows/worldid-onchain-verifier

# Deploy to Sepolia
chainlink cre deploy workflow.yaml --network sepolia

# Test with sample proof
chainlink cre test workflow.yaml --input test-proof.json
```

### 2. Configure Environment

```bash
# Set environment variables
export API_URL=https://api.totibase.com
export API_KEY=your-api-key
export NOTIFICATION_WEBHOOK_URL=https://...
export ALERT_WEBHOOK_URL=https://...
export WORKFLOW_SIGNER_ADDRESS=0x...
```

### 3. Deploy to Mainnet

```bash
# Deploy to mainnet
chainlink cre deploy workflow.yaml --network mainnet

# Verify deployment
chainlink cre status <workflow-id>
```

## World ID Integration

### Verification Levels

**Orb Verification:**

- Highest level of verification
- Requires in-person verification at Orb
- Proves unique personhood
- Recommended for high-value agents

**Device Verification:**

- Lower level of verification
- Uses device biometrics
- Faster and more accessible
- Suitable for most agents

### Nullifier Hash

- Unique identifier for each verification
- Prevents double verification
- Cannot be linked to World ID
- Stored on-chain permanently

### Merkle Root

- Root of World ID merkle tree
- Updated periodically by World ID
- Used to verify proof validity
- Must match current root

## Security

### Nullifier Reuse Prevention

- Checks nullifier before verification
- Fails immediately if already used
- Emits high-priority alert
- Prevents Sybil attacks

### Proof Validation

- Validates proof format before submission
- Verifies with World ID contract
- Records all attempts on-chain
- Monitors for suspicious patterns

### Authorization

- Requires workflow signer signature
- Rate limited per wallet
- Only authorized workflows can update registry

## Monitoring

### Metrics

- `worldid_verifications_total` - Total verifications by level
- `worldid_verification_duration` - Time taken for verification
- `worldid_verification_gas_used` - Gas used per verification
- `worldid_nullifier_reuse_attempts` - Reuse attempt count

### Alerts

- Verification failure notifications
- Nullifier reuse attempt alerts (high priority)
- Gas usage anomalies
- API update failures

## Error Handling

### Verification Failure

- Workflow fails immediately
- Returns detailed error message
- No on-chain record created
- User notified of failure

### Registry Update Failure

- Retries up to 3 times
- Exponential backoff
- Verification still valid even if registry update fails
- Manual recovery possible

### API Update Failure

- Logs error but continues
- Verification still recorded on-chain
- Can be synced later
- Doesn't affect verification validity

## Cost Estimation

### Gas Costs

- Proof verification: ~200,000 gas
- Registry update: ~50,000 gas
- Total: ~250,000 gas (~$10-25 depending on gas price)

### Optimization

- Batch verifications when possible
- Use cheaper verification level when appropriate
- Cache merkle roots
- Optimize contract calls

## Testing

### Unit Tests

```bash
# Test proof validation
npm run test:proof-validation

# Test nullifier checking
npm run test:nullifier-check

# Test full workflow
npm run test:workflow
```

### Integration Tests

```bash
# Test with World ID testnet
npm run test:worldid-testnet

# Test with agent registry
npm run test:registry-integration

# End-to-end test
npm run test:e2e
```

## Troubleshooting

### "Invalid proof format"

- Check nullifier hash is 32 bytes hex
- Verify merkle root format
- Ensure proof is not empty

### "Nullifier already used"

- This World ID has already verified an agent
- Cannot reuse same World ID
- Need different World ID for new agent

### "Verification failed"

- Proof may be invalid
- Merkle root may be outdated
- Check World ID contract status

### "Registry update failed"

- Check agent exists
- Verify workflow is authorized
- Check gas limits

## Future Enhancements

1. **Batch Verification** - Verify multiple agents in one transaction
2. **Proof Caching** - Cache valid proofs for faster verification
3. **Automatic Merkle Root Updates** - Sync with World ID automatically
4. **Verification Expiry** - Require re-verification after time period
5. **Multi-Level Requirements** - Different levels for different agent types

## References

- [World ID Documentation](https://docs.worldcoin.org/id)
- [World ID Smart Contracts](https://github.com/worldcoin/world-id-contracts)
- [Chainlink CRE Documentation](https://docs.chain.link/chainlink-automation/guides/cre)
- [Agent Registry Contract](../../contracts/AgentRegistry.sol)
- [Backend Integration](../../backend/server-redis.js)
