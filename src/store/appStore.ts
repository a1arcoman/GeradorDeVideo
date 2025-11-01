import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  AppConfig,
  AppState,
  AppStatus,
  AppResultsState,
  BatchConfig,
  CodeStatus,
  FormatConfig,
  HistoryItem,
  ParallelConfig,
  ProgressState,
  ResultSummary,
  SimulationItem,
  TestResultDetail,
  ThreadState,
  ValidationDetail,
  ValidationSummary,
} from '../types';
import { buildAttemptDistribution, buildHeatmap, buildSuccessTimeline, getBaseRequestDelay } from '../utils/calculations';
import { combineConfig, parseCodes, validateCodes } from '../utils/codeValidator';

const generateId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const initialConfig: AppConfig = {
  mode: 'sandbox',
  delayBetweenRequests: 1,
  format: {
    expectedLength: 12,
    allowLowercase: true,
    allowUppercase: false,
    allowNumbers: true,
    allowSpecial: false,
    entropyThreshold: 2.5,
  },
  rateLimit: {
    requestsPerMinute: 30,
    initialDelayMs: 1000,
    backoffFactor: 2,
    maxDelaySeconds: 64,
    jitter: true,
    aggressiveMode: false,
    delayBetweenRequests: 1,
    maxRetries: 5,
    maxAttemptsPerCode: 5,
    blockWindowMinutes: 30,
    blockAfterFailures: 5,
    testInBatch: false,
  },
  batch: {
    batchSize: 100,
    sequential: true,
    pauseBetween: false,
    pauseSeconds: 5,
  },
  parallel: {
    threads: 4,
    intelligentDistribution: true,
  },
  sandbox: {
    environment: 'sandbox',
    dataset: null,
    productionConfirmed: false,
  },
};

const initialSummary: ResultSummary = {
  total: 0,
  valid: 0,
  invalid: 0,
  suspicious: 0,
  untested: 0,
  blockedRequests: 0,
  blockedIps: 0,
  successRate: 0,
  durationMs: 0,
  throughput: 0,
  averageMs: 0,
  duplicatesDetected: 0,
  wordlistPatterns: 0,
  bruteForceAlerts: 0,
  similarPairs: 0,
};

const cloneInitialResults = (): AppResultsState => ({
  summary: { ...initialSummary },
  details: [],
  heatmap: [],
  attemptDistribution: [],
  timeline: [],
});

const initialProgress: ProgressState = {
  total: 0,
  processed: 0,
  currentBatch: 0,
  batchesTotal: 0,
  batchProcessed: 0,
  startedAt: null,
  estimatedCompletionMs: null,
};

const createThreads = (threads: number): ThreadState[] =>
  Array.from({ length: threads }, (_, index) => ({
    id: index + 1,
    status: 'idle',
  }));

const deriveSummary = (
  details: TestResultDetail[],
  validationSummary: ValidationSummary | null,
  total: number,
  startedAt: number | null,
  config: AppConfig,
): ResultSummary => {
  const valid = details.filter((detail) => detail.status === 'valid').length;
  const invalid = details.filter((detail) => detail.status === 'invalid').length;
  const suspicious = details.filter((detail) => detail.status === 'suspicious').length;
  const processed = details.length;
  const untested = Math.max(total - processed, 0);
  const blockedRequests = details.filter((detail) => detail.attempts >= config.rateLimit.blockAfterFailures && detail.status !== 'valid').length;
  const bruteForceAlerts = details.filter((detail) => detail.status === 'invalid' && detail.attempts >= 3 && detail.timeMs < 500).length;
  const durationMs = startedAt ? Date.now() - startedAt : 0;
  const averageMs = processed ? details.reduce((sum, detail) => sum + detail.timeMs, 0) / processed : 0;
  const throughput = durationMs ? (processed / durationMs) * 1000 : 0;

  return {
    total,
    valid,
    invalid,
    suspicious,
    untested,
    blockedRequests,
    blockedIps: 0,
    successRate: processed ? (valid / processed) * 100 : 0,
    durationMs,
    throughput,
    averageMs,
    duplicatesDetected: validationSummary?.duplicates ?? 0,
    wordlistPatterns: validationSummary?.wordlistMatches ?? 0,
    bruteForceAlerts,
    similarPairs: validationSummary?.similarityPairs ?? 0,
  };
};

const prepareSimulationQueue = (details: ValidationDetail[], batchConfig: BatchConfig): SimulationItem[] =>
  details.map((detail, index) => ({
    code: detail.code,
    validation: detail,
    batchIndex: Math.floor(index / Math.max(batchConfig.batchSize, 1)),
  }));

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      status: 'IDLE',
      inputCodes: '',
      parsedCodes: [],
      config: initialConfig,
      validationSummary: null,
      validationDetails: [],
      results: cloneInitialResults(),
      progress: initialProgress,
      threads: createThreads(initialConfig.parallel.threads),
      history: [],
      simulation: null,
      savingHistory: true,

      setInputCodes: (value) => {
        const parsedCodes = parseCodes(value);
        set({ inputCodes: value, parsedCodes });
      },

      updateConfig: (patch) => {
        const current = get().config;
        set({ config: combineConfig({ ...current, ...patch }) });
      },

      updateFormatConfig: (patch) => {
        set((state) => ({
          config: {
            ...state.config,
            format: {
              ...state.config.format,
              ...patch,
            },
          },
        }));
      },

      updateRateLimitConfig: (patch) => {
        set((state) => ({
          config: {
            ...state.config,
            rateLimit: {
              ...state.config.rateLimit,
              ...patch,
            },
          },
        }));
      },

      updateBatchConfig: (patch) => {
        set((state) => ({
          config: {
            ...state.config,
            batch: {
              ...state.config.batch,
              ...patch,
            },
          },
        }));
      },

      updateParallelConfig: (patch) => {
        set((state) => {
          const threads = Math.max(1, patch.threads ?? state.config.parallel.threads);
          return {
            config: {
              ...state.config,
              parallel: {
                ...state.config.parallel,
                ...patch,
                threads,
              },
            },
            threads: createThreads(threads),
          };
        });
      },

      updateSandboxConfig: (patch) => {
        set((state) => ({
          config: {
            ...state.config,
            sandbox: {
              ...state.config.sandbox,
              ...patch,
            },
          },
        }));
      },

      toggleHistorySaving: (value) => set({ savingHistory: value }),

      runLocalValidation: () => {
        const { parsedCodes, config } = get();
        if (parsedCodes.length === 0) {
          set({ validationSummary: null, validationDetails: [], status: 'IDLE' });
          return;
        }

        set({ status: 'VALIDATING' });
        const { summary, details } = validateCodes(parsedCodes, config.format);
        set({ validationSummary: summary, validationDetails: details, status: 'IDLE' });
      },

      resetResults: () => {
        set({ results: cloneInitialResults(), progress: initialProgress, threads: createThreads(get().config.parallel.threads) });
      },

      startTesting: () => {
        const state = get();
        const { validationDetails, config } = state;
        if (validationDetails.length === 0) return;

        const queue = prepareSimulationQueue(validationDetails, config.batch);
        const total = queue.length;
        const batchesTotal = Math.max(1, Math.ceil(total / Math.max(config.batch.batchSize, 1)));

        const summary = {
          ...initialSummary,
          total,
          duplicatesDetected: state.validationSummary?.duplicates ?? 0,
          wordlistPatterns: state.validationSummary?.wordlistMatches ?? 0,
          similarPairs: state.validationSummary?.similarityPairs ?? 0,
        };

        set({
          status: 'TESTING',
          simulation: {
            queue,
            pointer: 0,
            paused: false,
          },
          progress: {
            total,
            processed: 0,
            currentBatch: 1,
            batchesTotal,
            batchProcessed: 0,
            startedAt: Date.now(),
            estimatedCompletionMs: null,
          },
          results: {
            summary,
            details: [],
            heatmap: [],
            attemptDistribution: [],
            timeline: [],
          },
          threads: createThreads(config.parallel.threads),
        });
      },

      processSimulationTick: (count, intervalMs) => {
        const state = get();
        if (state.status !== 'TESTING' || !state.simulation || state.simulation.paused) {
          return;
        }

        const { simulation } = state;
        const queue = simulation.queue;
        let pointer = simulation.pointer;
        if (pointer >= queue.length) {
          return;
        }

        const threads = [...state.threads];
        const updates: TestResultDetail[] = [];
        const processedCount = Math.min(count, queue.length - pointer);

        for (let i = 0; i < processedCount; i++) {
          const item = queue[pointer];
          const detail = item.validation;
          const threadIndex = i % threads.length;
          const attempts = Math.min(state.config.rateLimit.maxAttemptsPerCode, detail.suspiciousPatterns.length > 0 ? 2 : 1);
          const baseTime = intervalMs * (state.config.parallel.intelligentDistribution ? 0.8 : 1.2);
          const entropyFactor = Math.max(0.6, 1.4 - detail.entropy / 5);
          const timeMs = Math.round(baseTime * entropyFactor + Math.random() * 120);

          let status: CodeStatus = 'valid';
          let reason: string | undefined;

          if (!detail.lengthValid) {
            status = 'invalid';
            reason = 'Comprimento inválido';
          } else if (!detail.allowedCharsValid) {
            status = 'invalid';
            reason = 'Caracteres não permitidos';
          } else if (detail.entropy < state.config.format.entropyThreshold && detail.suspiciousPatterns.length === 0) {
            status = 'suspicious';
            reason = 'Entropia baixa';
          } else if (detail.suspiciousPatterns.length > 0) {
            status = 'suspicious';
            reason = detail.suspiciousPatterns[0];
          }

          const riskLevel: TestResultDetail['riskLevel'] = status === 'valid' ? 'low' : detail.risk;

          updates.push({
            code: item.code,
            status,
            attempts,
            timeMs,
            reason,
            riskLevel,
            batchIndex: item.batchIndex,
            threadId: threads[threadIndex]?.id ?? threadIndex + 1,
            entropy: detail.entropy,
          });

          threads[threadIndex] = {
            id: threads[threadIndex]?.id ?? threadIndex + 1,
            status: status === 'valid' ? 'success' : status === 'invalid' ? 'failure' : 'testing',
            code: item.code,
            startedAt: Date.now(),
            lastDuration: timeMs,
          };

          pointer += 1;
        }

        const newDetails = [...state.results.details, ...updates];
        const totalProcessed = newDetails.length;
        const total = state.progress.total;
        const batchesTotal = state.progress.batchesTotal;
        const batchSize = Math.max(state.config.batch.batchSize, 1);
        const currentBatch = Math.min(batchesTotal, Math.floor(totalProcessed / batchSize) + 1);
        const batchProcessed = totalProcessed % batchSize;
        const remaining = Math.max(total - totalProcessed, 0);

        const baseDelay = getBaseRequestDelay(state.config);
        const estimatedCompletionMs = totalProcessed
          ? Math.round((remaining * (Date.now() - (state.progress.startedAt ?? Date.now()))) / totalProcessed)
          : remaining * baseDelay;

        const summary = deriveSummary(
          newDetails,
          state.validationSummary,
          total,
          state.progress.startedAt,
          state.config,
        );

        const heatmap = buildHeatmap(newDetails);
        const attemptDistribution = buildAttemptDistribution(newDetails);
        const timeline = buildSuccessTimeline(newDetails);

        set({
          simulation: {
            ...simulation,
            pointer,
          },
          threads,
          results: {
            summary,
            details: newDetails,
            heatmap,
            attemptDistribution,
            timeline,
          },
          progress: {
            ...state.progress,
            processed: totalProcessed,
            currentBatch,
            batchProcessed,
            estimatedCompletionMs,
          },
        });

        if (pointer >= queue.length) {
          get().finalizeTesting('COMPLETED');
        }
      },

      pauseTesting: () => {
        const { simulation, status } = get();
        if (!simulation || status !== 'TESTING') return;
        set({
          simulation: { ...simulation, paused: true },
          status: 'PAUSED',
        });
      },

      resumeTesting: () => {
        const { simulation, status } = get();
        if (!simulation || status !== 'PAUSED') return;
        set({
          simulation: { ...simulation, paused: false },
          status: 'TESTING',
        });
      },

      cancelTesting: () => {
        set({
          status: 'IDLE',
          simulation: null,
          progress: initialProgress,
          threads: createThreads(get().config.parallel.threads),
        });
      },

      skipCurrentBatch: () => {
        const state = get();
        if (!state.simulation) return;

        const pointer = state.simulation.pointer;
        const batchSize = Math.max(state.config.batch.batchSize, 1);
        const currentBatchIndex = Math.floor(pointer / batchSize);
        const batchEnd = Math.min((currentBatchIndex + 1) * batchSize, state.progress.total);

        const skipped = batchEnd - pointer;
        if (skipped <= 0) return;

        const newDetails = [...state.results.details];
        for (let i = 0; i < skipped; i++) {
          const item = state.simulation.queue[pointer + i];
          newDetails.push({
            code: item.code,
            status: 'untested',
            attempts: 0,
            timeMs: 0,
            riskLevel: 'medium',
            batchIndex: item.batchIndex,
            threadId: 0,
            entropy: item.validation.entropy,
          });
        }

        const newPointer = pointer + skipped;
        const summary = deriveSummary(
          newDetails,
          state.validationSummary,
          state.progress.total,
          state.progress.startedAt,
          state.config,
        );

        set({
          simulation: {
            ...state.simulation,
            pointer: newPointer,
          },
          results: {
            ...state.results,
            details: newDetails,
            summary,
            heatmap: buildHeatmap(newDetails),
            attemptDistribution: buildAttemptDistribution(newDetails),
            timeline: buildSuccessTimeline(newDetails),
          },
          progress: {
            ...state.progress,
            processed: newDetails.length,
            currentBatch: Math.min(state.progress.batchesTotal, Math.floor(newDetails.length / batchSize) + 1),
            batchProcessed: newDetails.length % batchSize,
          },
        });
      },

      finalizeTesting: (status: AppStatus = 'COMPLETED') => {
        const state = get();
        const finalStatus: AppStatus = status;
        set({ status: finalStatus, simulation: null });

        if (state.savingHistory && state.results.details.length > 0) {
          const historyItem: HistoryItem = {
            id: generateId(),
            name: `Teste ${new Date().toLocaleString('pt-BR')}`,
            timestamp: Date.now(),
            config: combineConfig(state.config),
            results: state.results,
            validationSummary: state.validationSummary,
            favorite: false,
          };
          get().addHistoryEntry(historyItem);
        }
      },

      addHistoryEntry: (item) => {
        set((state) => {
          const history = [item, ...state.history].slice(0, 50);
          return { history };
        });
      },

      removeHistoryEntry: (id) => {
        set((state) => ({ history: state.history.filter((entry) => entry.id !== id) }));
      },

      clearHistory: () => {
        set({ history: [] });
      },

      toggleFavoriteHistory: (id) => {
        set((state) => ({
          history: state.history.map((entry) =>
            entry.id === id
              ? {
                  ...entry,
                  favorite: !entry.favorite,
                }
              : entry,
          ),
        }));
      },

      renameHistoryEntry: (id, name) => {
        set((state) => ({
          history: state.history.map((entry) => (entry.id === id ? { ...entry, name } : entry)),
        }));
      },

      loadHistoryEntry: (id) => {
        const item = get().history.find((entry) => entry.id === id);
        if (!item) return;
        set({
          config: combineConfig(item.config),
          validationSummary: item.validationSummary,
          validationDetails: [],
          results: item.results,
          status: 'COMPLETED',
        });
      },
    }),
    {
      name: 'code-validator-pro-store',
      storage: createJSONStorage(() => {
        if (typeof window !== 'undefined') {
          return window.localStorage;
        }
        const memoryStorage: Storage = {
          get length() {
            return 0;
          },
          clear: () => undefined,
          getItem: () => null,
          key: () => null,
          removeItem: () => undefined,
          setItem: () => undefined,
        };
        return memoryStorage;
      }),
      partialize: (state) => ({
        config: state.config,
        history: state.history,
        savingHistory: state.savingHistory,
      }),
    },
  ),
);
