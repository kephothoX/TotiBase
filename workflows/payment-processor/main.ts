/**
 * Payment Processor Workflow Handler
 * HTTP-triggered workflow that processes x402 micropayments
 */

import {
  HTTPCapability,
  EVMClient,
  handler,
  Runner,
  type Runtime,
  type HTTPPayload,
} from '@chainlink/cre-sdk';
import { z } from 'zod';

const configSchema = z.object({
  x402PaymentHubAddress: z.string(),
  agentRegistryAddress: z.string(),
  chainSelector: z.string(),
  minPaymentAmount: z.string(),
  platformAddress: z.string(),
  operationsAddress: z.string(),
  maxRetries: z.number(),
});

type Config = z.infer<typeof configSchema>;

const onHttpTrigger = (
  runtime: Runtime<Config>,
  payload: HTTPPayload
): string => {
  const startTime = Number(runtime.now());
  runtime.log('Payment Processor workflow triggered');

  try {
    const bodyText = new TextDecoder().decode(payload.input);
    const data = JSON.parse(bodyText);

    runtime.log(`Processing event: ${data.eventType}`);
    runtime.log(`Payment ID: ${data.paymentId}`);

    const executionTime = Number(runtime.now()) - startTime;
    runtime.log(`Payment event processed successfully in ${executionTime}ms`);

    return JSON.stringify({
      success: true,
      eventType: data.eventType,
      paymentId: data.paymentId,
      executionTime,
    });
  } catch (error) {
    const executionTime = Number(runtime.now()) - startTime;
    const err = error instanceof Error ? error : new Error(String(error));
    runtime.log(`Payment event processing failed: ${err.message}`);
    return JSON.stringify({
      success: false,
      error: err.message,
      executionTime,
    });
  }
};

const initWorkflow = (config: Config) => {
  const httpTrigger = new HTTPCapability();
  return [
    handler(
      httpTrigger.trigger({
        authorizedKeys: [
          {
            type: 'KEY_TYPE_ECDSA_EVM',
            publicKey: config.platformAddress,
          },
        ],
      }),
      onHttpTrigger
    ),
  ];
};

export async function main() {
  const runner = await Runner.newRunner<Config>({ configSchema });
  await runner.run(initWorkflow);
}
