export type ModeOption = 'quick' | 'secure' | 'sandbox' | 'analysis';
export type EnvironmentMode = 'production' | 'sandbox' | 'simulation';
export type AppStatus = 'IDLE' | 'VALIDATING' | 'TESTING' | 'PAUSED' | 'COMPLETED' | 'ERROR';
export type RiskLevel = 'low' | 'medium' | 'high';
export type CodeStatus = 'valid' | 'invalid' | 'untested' | 'suspicious';

export interface FormatConfig {
  expectedLength: number;
  allowLowercase: boolean;
  allowUppercase: boolean;
  allowNumbers: boolean;
  allowSpecial: boolean;
  entropyThreshold: number;
}

export interface RateLimitConfig {
  requestsPerMinute: number;
  initialDelayMs: number;
  backoffFactor: number;
  maxDelaySeconds: number;
  jitter: boolean;
  aggressiveMode: boolean;
  delayBetweenRequests: number;
  maxRetries: number;
  maxAttemptsPerCode: number;
  blockWindowMinutes: number;
  blockAfterFailures: number;
  testInBatch: boolean;
}

export interface BatchConfig {
  batchSize: number;
  sequential: boolean;
  pauseBetween: boolean;
  pauseSeconds: number;
}

export interface ParallelConfig {
  threads: number;
  intelligentDistribution: boolean;
}

export type SandboxDataset = 'balanced' | 'fraud' | 'duplicates';

export interface SandboxConfig {
  environment: EnvironmentMode;
  dataset: SandboxDataset | null;
  productionConfirmed: boolean;
}

export interface AppConfig {
  mode: ModeOption;
  format: FormatConfig;
  rateLimit: RateLimitConfig;
  batch: BatchConfig;
  parallel: ParallelConfig;
  sandbox: SandboxConfig;
  delayBetweenRequests: number;
}

export interface ValidationDetail {
  code: string;
  lengthValid: boolean;
  allowedCharsValid: boolean;
  entropy: number;
  suspiciousPatterns: string[];
  similarityGroup?: string;
  risk: RiskLevel;
  formatStatus: CodeStatus;
  uniqueCharCount: number;
}

export interface ValidationSummary {
  total: number;
  validLength: number;
  invalidLength: number;
  validChars: number;
  invalidChars: number;
  lowEntropy: number;
  suspicious: number;
  duplicates: number;
  similarityPairs: number;
  wordlistMatches: number;
  riskSignal: 'safe' | 'warning' | 'danger';
}

export interface SimulationItem {
  code: string;
  validation: ValidationDetail;
  batchIndex: number;
}

export interface TestResultDetail {
  code: string;
  status: CodeStatus;
  attempts: number;
  timeMs: number;
  reason?: string;
  riskLevel: RiskLevel;
  batchIndex: number;
  threadId: number;
  entropy: number;
}

export interface ResultSummary {
  total: number;
  valid: number;
  invalid: number;
  suspicious: number;
  untested: number;
  blockedRequests: number;
  blockedIps: number;
  successRate: number;
  durationMs: number;
  throughput: number;
  averageMs: number;
  duplicatesDetected: number;
  wordlistPatterns: number;
  bruteForceAlerts: number;
  similarPairs: number;
}

export interface PerformanceHeatPoint {
  hour: number;
  quarter: number;
  value: number;
}

export interface AppResultsState {
  summary: ResultSummary;
  details: TestResultDetail[];
  heatmap: PerformanceHeatPoint[];
  attemptDistribution: Array<{ attempt: number; count: number }>;
  timeline: Array<{ timestamp: number; successRate: number }>;
}

export interface ProgressState {
  total: number;
  processed: number;
  currentBatch: number;
  batchesTotal: number;
  batchProcessed: number;
  startedAt: number | null;
  estimatedCompletionMs: number | null;
}

export interface ThreadState {
  id: number;
  status: 'idle' | 'testing' | 'success' | 'failure';
  code?: string;
  startedAt?: number;
  lastDuration?: number;
}

export interface HistoryItem {
  id: string;
  name: string;
  timestamp: number;
  config: AppConfig;
  results: AppResultsState;
  validationSummary: ValidationSummary | null;
  favorite: boolean;
}

export interface SimulationState {
  queue: SimulationItem[];
  pointer: number;
  paused: boolean;
}

export interface AppState {
  status: AppStatus;
  inputCodes: string;
  parsedCodes: string[];
  config: AppConfig;
  validationSummary: ValidationSummary | null;
  validationDetails: ValidationDetail[];
  results: AppResultsState;
  progress: ProgressState;
  threads: ThreadState[];
  history: HistoryItem[];
  simulation: SimulationState | null;
  savingHistory: boolean;
  setInputCodes: (value: string) => void;
  updateConfig: (patch: Partial<AppConfig>) => void;
  updateFormatConfig: (patch: Partial<FormatConfig>) => void;
  updateRateLimitConfig: (patch: Partial<RateLimitConfig>) => void;
  updateBatchConfig: (patch: Partial<BatchConfig>) => void;
  updateParallelConfig: (patch: Partial<ParallelConfig>) => void;
  updateSandboxConfig: (patch: Partial<SandboxConfig>) => void;
  toggleHistorySaving: (value: boolean) => void;
  runLocalValidation: () => void;
  startTesting: () => void;
  processSimulationTick: (count: number, intervalMs: number) => void;
  pauseTesting: () => void;
  resumeTesting: () => void;
  cancelTesting: () => void;
  skipCurrentBatch: () => void;
  finalizeTesting: (status?: AppStatus) => void;
  addHistoryEntry: (item: HistoryItem) => void;
  removeHistoryEntry: (id: string) => void;
  toggleFavoriteHistory: (id: string) => void;
  renameHistoryEntry: (id: string, name: string) => void;
  loadHistoryEntry: (id: string) => void;
  clearHistory: () => void;
  resetResults: () => void;
}
