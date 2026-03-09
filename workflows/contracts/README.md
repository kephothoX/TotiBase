# Contract Bindings

This directory contains TypeScript bindings for smart contracts used in CRE workflows.

## Auto-Generated Files

These files are auto-generated from Solidity contracts. DO NOT EDIT MANUALLY.

- `AgentRegistry.ts` - Bindings for AgentRegistry contract
- `X402PaymentHub.ts` - Bindings for X402PaymentHub contract
- `CREWorkflowManager.ts` - Bindings for CREWorkflowManager contract

## Regenerating Bindings

To regenerate the bindings after updating contracts:

```bash
npx ts-node scripts/generate-bindings.ts
```

## Usage in Workflows

```typescript
import { AgentRegistryABI, IAgentRegistry } from '../contracts';

// Use in EVM client calls
const result = evmClient.callContract(runtime, {
  call: encodeCallMsg({
    to: contractAddress,
    data: encodeFunctionData({
      abi: AgentRegistryABI,
      functionName: 'getAgent',
      args: [agentId],
    }),
  }),
}).result();
```

## Note

For full type-safe contract interactions, consider using:
- [viem](https://viem.sh/) for encoding/decoding
- [ethers](https://docs.ethers.org/) for contract interactions
