import type { AppConfig, PerformanceHeatPoint, RateLimitConfig, TestResultDetail } from '../types';

export const generateRateLimitTimeline = (config: RateLimitConfig, attempts: number) => {
  const timeline: Array<{ attempt: number; delayMs: number; cumulativeMs: number }> = [];
  let delay = Math.max(config.initialDelayMs, 10);
  let cumulative = 0;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const jitterMultiplier = config.jitter ? 0.85 + Math.random() * 0.3 : 1;
    const adjustedDelay = Math.min(delay * jitterMultiplier, config.maxDelaySeconds * 1000);
    cumulative += adjustedDelay;
    timeline.push({
      attempt,
      delayMs: Math.round(adjustedDelay),
      cumulativeMs: Math.round(cumulative),
    });

    delay = Math.min(delay * config.backoffFactor, config.maxDelaySeconds * 1000);
  }

  return timeline;
};

export const getBaseRequestDelay = (config: AppConfig): number => {
  const base = 60000 / Math.max(config.rateLimit.requestsPerMinute, 1);
  const delayBetween = config.delayBetweenRequests * 1000;
  const threadFactor = Math.max(config.parallel.threads, 1);
  return Math.max(50, (base + delayBetween) / threadFactor);
};

export const buildAttemptDistribution = (details: TestResultDetail[]) => {
  const distribution = new Map<number, number>();
  details.forEach((detail) => {
    distribution.set(detail.attempts, (distribution.get(detail.attempts) ?? 0) + 1);
  });

  return Array.from({ length: 5 }, (_, index) => {
    const attempt = index + 1;
    return {
      attempt,
      count: distribution.get(attempt) ?? 0,
    };
  });
};

export const buildSuccessTimeline = (details: TestResultDetail[]) => {
  const timeline: Array<{ timestamp: number; successRate: number }> = [];
  let successes = 0;

  details.forEach((detail, index) => {
    if (detail.status === 'valid') successes += 1;
    const timestamp = Date.now() - (details.length - index) * 250;
    timeline.push({
      timestamp,
      successRate: (successes / (index + 1)) * 100,
    });
  });

  return timeline;
};

export const buildHeatmap = (details: TestResultDetail[]): PerformanceHeatPoint[] => {
  const buckets = new Map<string, number>();

  details.forEach((detail, index) => {
    const hour = (index % 24);
    const quarter = index % 4;
    const key = `${hour}-${quarter}`;
    buckets.set(key, (buckets.get(key) ?? 0) + (detail.status === 'valid' ? 2 : 1));
  });

  const heatmap: PerformanceHeatPoint[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let quarter = 0; quarter < 4; quarter++) {
      const key = `${hour}-${quarter}`;
      heatmap.push({
        hour,
        quarter,
        value: buckets.get(key) ?? 0,
      });
    }
  }

  return heatmap;
};
