import { BACKGROUND_CONTEXT } from '@earendil-works/chord/context';
import { RemoteHttpEnv } from './http-env.ts';

const BOX_PORT = 8080;
const BOOT_TRIES = 450;
const BOOT_POLL_MS = 200;
const COLD_STARTS_KEY = 'box-cold-starts-ms';

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type ContainerOptions = {
  readonly internet: boolean;
  readonly lifetimeMs?: number;
  readonly cwd?: string;
  readonly env?: Record<string, string>;
};

const started = async (ctx: DurableObjectState, options: ContainerOptions) => {
  const container = ctx.container;
  if (container === undefined) throw new Error('this Durable Object has no container');
  const lifetimeMs = options.lifetimeMs;
  if (lifetimeMs !== undefined) {
    if (!Number.isSafeInteger(lifetimeMs) || lifetimeMs <= 0) throw new Error('Invalid container lifetime');
    const deadline = await ctx.storage.transaction(async (transaction) => {
      const prior = await transaction.get<number>('search-container-deadline');
      const end = prior ?? Date.now() + lifetimeMs;
      if (prior === undefined) await transaction.put('search-container-deadline', end);
      return end;
    });
    const alarm = await ctx.storage.getAlarm();
    if (alarm === null || alarm > deadline) await ctx.storage.setAlarm(deadline);
    if (Date.now() >= deadline) {
      if (container.running) await container.destroy();
      throw new Error('Container lifetime exhausted');
    }
  }
  const cold = !container.running;
  const bootStarted = Date.now();
  if (cold)
    container.start({
      enableInternet: options.internet,
      ...(options.env === undefined ? {} : { env: options.env }),
    });
  const port = container.getTcpPort(BOX_PORT);
  let last = '';
  for (let attempt = 0; attempt < BOOT_TRIES; attempt++) {
    const reply = await port.fetch('http://box/').catch((error: unknown) => String(error));
    if (typeof reply !== 'string' && reply.ok) {
      if (cold) {
        const elapsed = Math.max(1, Date.now() - bootStarted);
        const prior = (await ctx.storage.get<readonly number[]>(COLD_STARTS_KEY)) ?? [];
        await ctx.storage.put(COLD_STARTS_KEY, [...prior, elapsed]);
      }
      return port;
    }
    last = typeof reply === 'string' ? reply : `HTTP ${reply.status}`;
    await pause(BOOT_POLL_MS);
  }
  throw new Error(`the container env server never answered: ${last}`);
};

export const coldStartsOf = async (ctx: DurableObjectState): Promise<readonly number[]> =>
  (await ctx.storage.get<readonly number[]>(COLD_STARTS_KEY)) ?? [];

export const containerEnv = (ctx: DurableObjectState, id: string, options: ContainerOptions) =>
  new RemoteHttpEnv({
    id,
    cwd: options.cwd ?? '/workspace',
    transport: async (path, init) => (await started(ctx, options)).fetch(`http://box${path}`, init),
  });

export const boxBoot = async (ctx: DurableObjectState, options: ContainerOptions) => {
  const reply: unknown = await (await (await started(ctx, options)).fetch('http://box/')).json();
  const boot = typeof reply === 'object' && reply !== null ? Reflect.get(reply, 'boot') : undefined;
  return typeof boot === 'string' ? boot : '';
};

export const stopBox = async (ctx: DurableObjectState) => {
  const container = ctx.container;
  if (container === undefined || !container.running) return false;
  await container.destroy().catch(() => undefined);
  return true;
};

export const runInBox = async (env: RemoteHttpEnv, command: readonly string[], timeout = 30) => {
  let output = '';
  const result = await env.exec(
    command,
    {
      timeout,
      onOutput: (text) => {
        output += text;
      },
    },
    BACKGROUND_CONTEXT,
  );
  return {
    exitCode: result.ok ? result.value.exitCode : -1,
    output: output.trim(),
    error: result.ok ? '' : result.error.code,
  };
};
