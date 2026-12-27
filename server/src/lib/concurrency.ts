import { AppError } from '../middleware/error-handler';

/**
 * Every scan launches a headless Chromium instance (~200-400 MB RAM). Without
 * a cap, a burst of requests can exhaust memory and crash the container.
 * This limiter runs at most `maxConcurrent` browser jobs at once and queues
 * up to `maxQueue` more; beyond that requests are rejected with 503.
 */
const maxConcurrent = Math.max(1, parseInt(process.env.MAX_CONCURRENT_SCANS || '2', 10) || 2);
const maxQueue = Math.max(0, parseInt(process.env.MAX_QUEUED_SCANS || '20', 10) || 20);

let active = 0;
const waiters: Array<() => void> = [];

export async function withBrowserSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= maxConcurrent) {
    if (waiters.length >= maxQueue) {
      throw new AppError('Scanner is busy. Please try again in a minute.', 503);
    }
    await new Promise<void>((resolve) => waiters.push(resolve));
  }
  active++;
  try {
    return await fn();
  } finally {
    active--;
    const next = waiters.shift();
    if (next) next();
  }
}
