import { useMemo } from 'react';
import { AppConfig, RateLimitConfig } from '../types';
import { generateRateLimitTimeline, getBaseRequestDelay } from '../utils/calculations';

interface UseRateLimitReturn {
  timeline: Array<{ attempt: number; delayMs: number; cumulativeMs: number }>;
  baseDelay: number;
  nextRequestIn: number;
}

export const useRateLimit = (config: AppConfig): UseRateLimitReturn => {
  const timeline = useMemo(() => generateRateLimitTimeline(config.rateLimit, config.rateLimit.maxRetries), [config.rateLimit]);

  const baseDelay = useMemo(() => getBaseRequestDelay(config), [config]);

  const nextRequestIn = useMemo(() => {
    if (timeline.length === 0) return baseDelay;
    return timeline[0].delayMs;
  }, [timeline, baseDelay]);

  return {
    timeline,
    baseDelay,
    nextRequestIn,
  };
};
