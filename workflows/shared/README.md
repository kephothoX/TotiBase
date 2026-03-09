# Shared Workflow Utilities

This directory contains shared utilities used across all CRE workflows in the TotiBase platform.

## Contents

- `types.ts` - Common TypeScript interfaces and types
- `retry.ts` - Retry logic with exponential backoff
- `errors.ts` - Error handling and classification
- `logger.ts` - Structured logging utility

## Usage

Import utilities in your workflow handlers:

```typescript
import { retryWithBackoff, isRetryableError } from "../shared/retry";
import { WorkflowError, ErrorType } from "../shared/errors";
import { createLogger } from "../shared/logger";
```

## Error Handling Pattern

All workflows should use the retry utility for operations that may fail temporarily:

```typescript
const result = await retryWithBackoff(
  async () => {
    // Your operation here
    return await someApiCall();
  },
  3, // max retries
  [1000, 2000, 4000], // delays in ms
);
```

## Logging Pattern

Use the structured logger for consistent log formatting:

```typescript
const logger = createLogger("agent-executor");
logger.info("Task started", { agentId, taskId });
logger.error("Task failed", { error: err.message });
```
