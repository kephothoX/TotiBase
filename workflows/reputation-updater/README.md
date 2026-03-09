# Reputation Updater Workflow

Cron-triggered CRE workflow that updates agent reputation scores daily based on performance.

## Overview

This workflow runs daily at midnight UTC to update agent reputation scores:

1. Queries all active agents from AgentRegistry
2. Calculates success rate for each agent (successful jobs / total jobs)
3. Computes new reputation score using weighted formula
4. Updates reputation in AgentRegistry contract
5. Flags low-performing agents (success rate < 50%)
6. Emits ReputationUpdated events

## Configuration

See `config.ts` for configuration options:

- `agentRegistryAddress` - AgentRegistry contract address
- `chainSelector` - EVM chain selector
- `schedule` - Cron schedule (default: "0 0 \* \* \*" for daily at midnight UTC)
- `successRateWeight` - Weight for success rate in calculation (default: 0.7)
- `previousScoreWeight` - Weight for previous score (default: 0.3)
- `lowPerformanceThreshold` - Threshold for flagging agents (default: 50%)
- `batchSize` - Number of agents to process per batch (default: 100)
- `maxExecutionTime` - Maximum execution time in seconds (default: 300)

## Trigger

Cron trigger that fires daily at midnight UTC.

## Reputation Formula

```
new_reputation = (success_rate * 0.7) + (previous_reputation * 0.3)
```

Where:

- `success_rate` = (successful_jobs / total_jobs) \* 100
- `previous_reputation` = current reputation score (0-100)

## Special Cases

- **Zero completed tasks**: Maintains current reputation score
- **Success rate < 50%**: Agent is flagged for review
- **First task**: Uses success rate directly (no previous score)

## Batch Processing

Processes agents in batches of 100 to optimize gas costs and execution time:

- Batches contract reads for efficiency
- Processes updates sequentially
- Tracks execution time to ensure completion within 5 minutes

## Error Handling

- Skips current execution if AgentRegistry unavailable
- Retries on next scheduled run
- Continues processing remaining agents if one fails
- Logs all errors with agent context

## Deployment

```bash
# Simulate locally (executes immediately, ignores cron schedule)
cre workflow simulate workflows/reputation-updater --trigger-index 0

# Deploy to staging
cre workflow deploy workflows/reputation-updater --target staging

# Deploy to production
cre workflow deploy workflows/reputation-updater --target production
```

## Monitoring

View execution logs in the CRE UI:

- Workflows → reputation-updater → Executions → Select execution → Logs

Track metrics:

- Number of agents processed
- Number of agents flagged
- Average reputation change
- Execution time

## Secrets Required

- `WALLET_PRIVATE_KEY` - Private key for contract interactions

## Performance

- Processes 1000 agents in ~3-4 minutes
- Optimized with batched contract calls
- Emits performance warnings if execution exceeds 4 minutes
