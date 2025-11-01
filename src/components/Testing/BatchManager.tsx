import { useMemo } from 'react';
import { Pause, Play, RefreshCw, SkipForward, Square, TimerReset } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { Badge } from '../Common/Badge';
import { formatDuration, formatNumber } from '../../utils/formatters';
import { useCodeTester } from '../../hooks/useCodeTester';

export const BatchManager = () => {
  const {
    config,
    progress,
    status,
    validationDetails,
    updateBatchConfig,
    updateRateLimitConfig,
    startTesting,
    pauseTesting,
    resumeTesting,
    skipCurrentBatch,
    cancelTesting,
  } = useAppStore((state) => ({
    config: state.config,
    progress: state.progress,
    status: state.status,
    validationDetails: state.validationDetails,
    updateBatchConfig: state.updateBatchConfig,
    updateRateLimitConfig: state.updateRateLimitConfig,
    startTesting: state.startTesting,
    pauseTesting: state.pauseTesting,
    resumeTesting: state.resumeTesting,
    skipCurrentBatch: state.skipCurrentBatch,
    cancelTesting: state.cancelTesting,
  }));

  useCodeTester();

  const isRunning = status === 'TESTING';
  const isPaused = status === 'PAUSED';
  const batchesRemaining = Math.max(progress.batchesTotal - progress.currentBatch, 0);
  const percentOverall = progress.total ? Math.round((progress.processed / progress.total) * 100) : 0;

  const currentBatchProgress = useMemo(() => {
    if (progress.total === 0) return 0;
    const batchSize = Math.max(config.batch.batchSize, 1);
    return Math.round((progress.batchProcessed / batchSize) * 100);
  }, [progress.batchProcessed, progress.total, config.batch.batchSize]);

  const estimated = progress.estimatedCompletionMs ?? 0;

  const handleToggleSequential = (value: boolean) => {
    updateBatchConfig({ sequential: value });
  };

  return (
    <SectionCard
      title="Gerenciador de lotes"
      subtitle="Controle total sobre o processamento em lote com visualização em tempo real e comandos instantâneos."
      action={<Badge tone={isRunning ? 'info' : status === 'COMPLETED' ? 'success' : 'neutral'}>Status: {status}</Badge>}
    >
      <div className="grid gap-6 lg:grid-cols-[1.1fr,1fr]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-600">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tamanho do lote</span>
                <input
                  type="number"
                  min={10}
                  max={1000}
                  step={10}
                  value={config.batch.batchSize}
                  onChange={(event) => updateBatchConfig({ batchSize: Number(event.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <p className="text-xs text-slate-500">Sugestões: 50, 100, 200, 500</p>
              </label>
              <label className="space-y-2 text-sm text-slate-600">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Pausa entre lotes (segundos)</span>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={config.batch.pauseSeconds}
                  onChange={(event) => updateBatchConfig({ pauseSeconds: Number(event.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={config.batch.sequential}
                  onChange={(event) => handleToggleSequential(event.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Processamento sequencial
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={config.batch.pauseBetween}
                  onChange={(event) => updateBatchConfig({ pauseBetween: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Pausar entre lotes
              </label>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-500">
              Batches totais previstos: {progress.batchesTotal || Math.ceil(validationDetails.length / Math.max(config.batch.batchSize, 1)) || 0}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">Progresso geral</p>
              <span className="text-xs text-slate-500">{formatNumber(progress.processed)} / {formatNumber(progress.total)} códigos</span>
            </div>
            <div className="h-3 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${percentOverall}%` }} />
            </div>
            <div className="text-xs text-slate-500 flex items-center justify-between">
              <span>Lote {progress.currentBatch} de {progress.batchesTotal}</span>
              <span>{percentOverall}% concluído</span>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Progresso do lote atual</p>
              <div className="mt-2 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-success rounded-full transition-all" style={{ width: `${currentBatchProgress}%` }} />
              </div>
              <p className="text-xs text-slate-500 mt-2">Batches restantes: {batchesRemaining}</p>
            </div>

            <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
              Tempo estimado restante: {estimated ? formatDuration(estimated) : 'calculando...'}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-700">Controles em tempo real</p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={startTesting}
                disabled={validationDetails.length === 0 || isRunning}
                className="inline-flex items-center gap-2 rounded-full bg-success px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Play className="w-4 h-4" /> Iniciar teste
              </button>
              <button
                onClick={isPaused ? resumeTesting : pauseTesting}
                disabled={!isRunning && !isPaused}
                className="inline-flex items-center gap-2 rounded-full bg-warning px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />} {isPaused ? 'Retomar' : 'Pausar'}
              </button>
              <button
                onClick={skipCurrentBatch}
                disabled={!isRunning}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                <SkipForward className="w-4 h-4" /> Pular lote atual
              </button>
              <button
                onClick={cancelTesting}
                disabled={!isRunning && !isPaused}
                className="inline-flex items-center gap-2 rounded-full bg-danger px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                <Square className="w-4 h-4" /> Cancelar tudo
              </button>
            </div>
            <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
              <TimerReset className="w-4 h-4 text-primary" /> Deslize para ajustar velocidade ao vivo durante o teste.
            </div>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Velocidade ao vivo (req/min)</span>
              <input
                type="range"
                min={5}
                max={600}
                value={config.rateLimit.requestsPerMinute}
                onChange={(event) => updateRateLimitConfig({ requestsPerMinute: Number(event.target.value) })}
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>5</span>
                <span className="font-semibold text-slate-700">{config.rateLimit.requestsPerMinute} req/min</span>
                <span>600</span>
              </div>
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4">
          <p className="text-sm font-semibold text-slate-700">Resumo do lote atual</p>
          <div className="grid gap-3 text-xs text-slate-500">
            <div className="rounded-xl bg-white border border-slate-200 px-4 py-3">
              <p className="font-semibold text-slate-700">Lote {progress.currentBatch} / {progress.batchesTotal}</p>
              <p>
                Códigos neste lote:{' '}
                {formatNumber(
                  Math.max(
                    0,
                    Math.min(config.batch.batchSize, progress.total - progress.processed + progress.batchProcessed),
                  ),
                )}
              </p>
              <p>Processados: {formatNumber(progress.batchProcessed)}</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 px-4 py-3">
              <p className="font-semibold text-slate-700">Taxa atual</p>
              <p>{config.rateLimit.requestsPerMinute} códigos/min • {Math.max(config.parallel.threads, 1)} threads</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 space-y-1">
              <p className="font-semibold text-slate-700">Janela de bloqueio</p>
              <p>Bloqueio automático após {config.rateLimit.blockAfterFailures} falhas por {config.rateLimit.blockWindowMinutes} minutos.</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 text-danger flex items-start gap-2">
              <RefreshCw className="w-4 h-4 mt-0.5" />
              <span>Modo agressivo e múltiplos threads podem resultar em bloqueio de IP. Ative jitter para dispersão.</span>
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
};
