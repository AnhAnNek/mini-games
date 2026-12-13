#!/usr/bin/env node
/**
 * Reproducible lightweight HTTP load test for Chess Arena.
 * Usage: BASE_URL=http://127.0.0.1:3000 CONCURRENCY=20 REQUESTS=200 node scripts/load-test.mjs
 */

const baseUrl = process.env.BASE_URL || 'http://127.0.0.1:3000';
const targetPath = process.env.TARGET_PATH || '/api/health';
const concurrency = Number(process.env.CONCURRENCY || 20);
const totalRequests = Number(process.env.REQUESTS || 200);

const latencies = [];
let completed = 0;
let failures = 0;

async function worker() {
  while (completed < totalRequests) {
    const idx = completed++;
    if (idx >= totalRequests) break;
    const start = performance.now();
    try {
      const res = await fetch(`${baseUrl}${targetPath}`);
      await res.text();
      if (!res.ok) failures++;
    } catch {
      failures++;
    } finally {
      latencies.push(performance.now() - start);
    }
  }
}

const started = performance.now();
await Promise.all(Array.from({ length: concurrency }, () => worker()));
const totalMs = performance.now() - started;

latencies.sort((a, b) => a - b);
const percentile = (p) => latencies[Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length))] ?? 0;

console.log(
  JSON.stringify(
    {
      url: `${baseUrl}${targetPath}`,
      totalRequests,
      concurrency,
      failures,
      durationMs: Number(totalMs.toFixed(2)),
      rps: Number(((totalRequests / totalMs) * 1000).toFixed(2)),
      latencyMs: {
        p50: Number(percentile(50).toFixed(2)),
        p95: Number(percentile(95).toFixed(2)),
        p99: Number(percentile(99).toFixed(2)),
      },
    },
    null,
    2,
  ),
);
