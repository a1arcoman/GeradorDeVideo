import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/appStore';
import { getBaseRequestDelay } from '../utils/calculations';

export const useCodeTester = () => {
  const { status, simulation, config, processSimulationTick } = useAppStore((state) => ({
    status: state.status,
    simulation: state.simulation,
    config: state.config,
    processSimulationTick: state.processSimulationTick,
  }));

  const hasSimulation = Boolean(simulation);
  const isPaused = simulation?.paused ?? false;

  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (status !== 'TESTING' || !hasSimulation || isPaused) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }

    const runTick = () => {
      const baseDelay = getBaseRequestDelay(config);
      const jitterMultiplier = config.rateLimit.jitter ? 0.8 + Math.random() * 0.4 : 1;
      const interval = Math.max(80, baseDelay * jitterMultiplier);
      const threads = Math.max(config.parallel.threads, 1);
      processSimulationTick(threads, interval);

      timeoutRef.current = window.setTimeout(runTick, interval);
    };

    timeoutRef.current = window.setTimeout(runTick, Math.max(100, config.rateLimit.initialDelayMs));

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [status, hasSimulation, isPaused, config, processSimulationTick]);
};
