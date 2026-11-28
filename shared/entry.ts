export type Stage = 'installable' | 'verified' | 'outlined' | 'idea';

export type Part = {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly product:
    | 'worker'
    | 'durable-object'
    | 'worker-loader'
    | 'container'
    | 'workers-ai'
    | 'ai-gateway'
    | 'kv'
    | 'd1'
    | 'vectorize'
    | 'r2'
    | 'queue'
    | 'workflow'
    | 'browser'
    | 'access'
    | 'external';
};

export type Edge = { readonly from: string; readonly to: string; readonly label?: string };

export type Entry = {
  readonly slug: string;
  readonly mark: string;
  readonly name: string;
  readonly oneLine: string;
  readonly stage: Stage;
  readonly shape: string;
  readonly parts: readonly Part[];
  readonly edges: readonly Edge[];
  readonly strengths: readonly string[];
  readonly limits: readonly string[];
  readonly install: { readonly status: 'ready' | 'planned' | 'none'; readonly plan: string };
  readonly evalPlan: string;
  readonly source: string;
  readonly links?: readonly { readonly label: string; readonly href: string }[];
  readonly build?: ShapeBuild;
  readonly evalAll?: EvalAll;
  readonly fleetBench?: FleetBenchEntry;
  readonly added?: string;
  readonly tools?: string;
  readonly traits?: Traits;
};

export type ShapeBuild = {
  readonly task: string;
  readonly infrastructure: string;
  readonly usd: number;
  readonly tokens: number;
  readonly seconds: number;
  readonly resumed: boolean;
  readonly on: string;
};

export type EvalAll = {
  readonly passed: number;
  readonly of: number;
  readonly usdPerTask: number;
  readonly capped: number;
  readonly medianSeconds: number;
  readonly note: string;
  readonly on: string;
};

export type ColdStartStats = {
  readonly count: number;
  readonly samplesMs: readonly number[];
  readonly p50Ms: number | null;
  readonly p95Ms: number | null;
  readonly maxMs: number | null;
};

export type FailedSeat = {
  readonly seat: number;
  readonly task: string;
  readonly reason: string;
};

export type FleetBenchRun = {
  readonly seats: number;
  readonly passed: number;
  readonly attempted: number;
  readonly makespanSeconds: number;
  readonly p50Seconds: number;
  readonly p95Seconds: number;
  readonly containerSeconds: number;
  readonly containerSecondsPerOk: number | null;
  readonly aiUsd: number;
  readonly projectedInfraUsd: number;
  readonly totalUsdPerOk: number | null;
  readonly sweptClean: boolean;
  readonly retryCount: number;
  readonly retriedSeats: number;
  readonly coldStart: ColdStartStats | null;
  readonly failedTasks: readonly FailedSeat[];
  readonly isolateCommands?: number;
  readonly totalCommands?: number;
};

export type FleetBenchEntry = {
  readonly model: string;
  readonly on: string;
  readonly oneSeat?: FleetBenchRun;
  readonly tenSeats?: FleetBenchRun;
  readonly onPareto10: boolean;
};

export type Traits = {
  readonly runsIn: string;
  readonly isolation: string;
  readonly internet: 'off' | 'on' | 'none' | 'allowlist';
  readonly state: string;
  readonly startup: 'instant' | 'container';
};
