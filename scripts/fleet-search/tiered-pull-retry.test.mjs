import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  createTieredPullCoordinator,
  isRetryableError,
} from '../../shapes/tiered-pull-fleet/src/tiered-pull-core.ts';

test('retries transient model_error behind fresh queued seats, then settles cleanly', () => {
  assert.equal(isRetryableError('model_error'), true);
  assert.equal(isRetryableError('HTTP 429 rate_limit'), true);
  assert.equal(isRetryableError('budget_exceeded'), false);
  assert.equal(isRetryableError(undefined), false);

  const c = createTieredPullCoordinator({
    concurrency: 2,
    maxBudgetUsd: 5,
    worstCasePerSeatUsd: 0.25,
    maxRetries: 2,
  });
  c.submit({ agent: 'a1', payload: 'p1', nowMs: 1 });
  c.submit({ agent: 'a2', payload: 'p2', nowMs: 2 });
  c.submit({ agent: 'a3', payload: 'p3', nowMs: 3 });

  const f1 = c.handleFailure('a1', 0.001, 'model_error', 10);
  assert.equal(f1.ok && f1.action, 'requeued');
  assert.equal(f1.ok && f1.action === 'requeued' && f1.attempt, 2);
  assert.equal(f1.ok && f1.action === 'requeued' && f1.next?.agent, 'a3');
  assert.equal(c.assignmentOf('a1').state, 'queued');
  assert.equal(c.metrics().retriedSeats, 1);
  assert.equal(c.metrics().totalRetries, 1);
  assert.equal(c.metrics().completed, 0);

  const d2 = c.complete('a2', 0.01, 20);
  assert.equal(d2.ok && d2.next?.agent, 'a1');
  assert.equal(d2.ok && d2.next?.attempt, 2);

  const d3 = c.complete('a3', 0.01, 30);
  assert.equal(d3.ok && d3.next, null);

  const f2 = c.handleFailure('a1', 0.002, 'model_error', 40);
  assert.equal(f2.ok && f2.action, 'reassigned');
  assert.equal(f2.ok && f2.action === 'reassigned' && f2.attempt, 3);
  assert.equal(c.metrics().retriedSeats, 1);
  assert.equal(c.metrics().totalRetries, 2);

  const f3 = c.handleFailure('a1', 0.008, 'model_error', 50);
  assert.equal(f3.ok && f3.action, 'failed');
  assert.equal(c.assignmentOf('a1').state, 'completed');
  assert.equal(c.metrics().completed, 3);
  assert.equal(c.metrics().reservedUsd, 0);
  assert.ok(Math.abs(c.metrics().settledUsd - 0.028) < 1e-9);
});

test('does not retry non-retryable errors', () => {
  const c = createTieredPullCoordinator({
    concurrency: 1,
    maxBudgetUsd: 1,
    worstCasePerSeatUsd: 0.25,
    maxRetries: 2,
  });
  c.submit({ agent: 's1', payload: 'p1', nowMs: 1 });
  const outcome = c.handleFailure('s1', 0.01, 'cancelled', 10);
  assert.equal(outcome.ok && outcome.action, 'failed');
  assert.equal(c.metrics().totalRetries, 0);
  assert.equal(c.metrics().completed, 1);
});
