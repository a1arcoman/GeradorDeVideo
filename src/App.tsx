import { useMemo, useState } from 'react';
import { Activity, ClipboardList, History, LayoutDashboard, Shield } from 'lucide-react';
import { CodeInputPanel } from './components/Input/CodeInputPanel';
import { LocalValidatorPanel } from './components/Validation/LocalValidatorPanel';
import { RateLimiterPanel } from './components/Testing/RateLimiterPanel';
import { EnvironmentSelector } from './components/Testing/EnvironmentSelector';
import { BatchManager } from './components/Testing/BatchManager';
import { ParallelExecutor } from './components/Testing/ParallelExecutor';
import { ResultsDashboard } from './components/Results/ResultsDashboard';
import { ExporterPanel } from './components/Results/ExporterPanel';
import { HistoryManager } from './components/History/HistoryManager';
import { Badge } from './components/Common/Badge';
import { useAppStore } from './store/appStore';
import { formatDuration, formatNumber } from './utils/formatters';

const tabs = [
  { key: 'input', label: 'Entrada', icon: ClipboardList },
  { key: 'validation', label: 'Validação', icon: Shield },
  { key: 'testing', label: 'Teste', icon: Activity },
  { key: 'results', label: 'Resultados', icon: LayoutDashboard },
  { key: 'history', label: 'Histórico', icon: History },
] as const;

function App() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]['key']>('input');
  const { config, status, progress, results } = useAppStore((state) => ({
    config: state.config,
    status: state.status,
    progress: state.progress,
    results: state.results,
  }));

  const statusDescription = useMemo(() => {
    switch (status) {
      case 'VALIDATING':
        return 'Validando formato localmente...';
      case 'TESTING':
        return `Testando lote ${progress.currentBatch}/${progress.batchesTotal}`;
      case 'PAUSED':
        return 'Teste pausado';
      case 'COMPLETED':
        return 'Teste concluído';
      case 'ERROR':
        return 'Erro durante teste';
      default:
        return 'Pronto para iniciar';
    }
  }, [status, progress.currentBatch, progress.batchesTotal]);

  const elapsed = useMemo(() => {
    if (!progress.startedAt) return 0;
    return Date.now() - progress.startedAt;
  }, [progress.startedAt, progress.processed, status]);

  const renderTab = () => {
    switch (activeTab) {
      case 'input':
        return <CodeInputPanel />;
      case 'validation':
        return <LocalValidatorPanel />;
      case 'testing':
        return (
          <div className="space-y-6">
            <EnvironmentSelector />
            <RateLimiterPanel />
            <BatchManager />
            <ParallelExecutor />
          </div>
        );
      case 'results':
        return (
          <div className="space-y-6">
            <ResultsDashboard />
            <ExporterPanel />
          </div>
        );
      case 'history':
        return <HistoryManager />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
        <header className="bg-white border border-slate-200 rounded-3xl shadow-sm p-6 lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
                🔐 CODE VALIDATOR PRO
                <span className="text-xs font-semibold text-primary px-3 py-1 bg-primary/10 rounded-full">Versão 2.1</span>
              </h1>
              <p className="text-sm text-slate-500 mt-2 max-w-3xl">
                Teste inteligente de códigos promocionais com validação local, sandbox, processamento em lote e rate limiting com backoff exponencial. Proteção completa contra abuso e fraude.
              </p>
            </div>
            <div className="flex flex-col items-end text-sm text-slate-500 gap-1">
              <span>Modo atual: <strong className="text-primary uppercase">{config.sandbox.environment}</strong></span>
              <span>Usuário: <strong>Anônimo</strong></span>
              <span>Códigos carregados: <strong>{formatNumber(results.summary.total || 0)}</strong></span>
            </div>
          </div>
          <nav className="mt-6 flex flex-wrap gap-3 text-sm">
            {tabs.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 transition ${
                  activeTab === key
                    ? 'border-primary bg-primary text-white shadow-sm'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-primary/40 hover:text-primary'
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </nav>
        </header>

        <main className="space-y-6">{renderTab()}</main>
      </div>

      <footer className="mx-auto mt-6 max-w-7xl rounded-t-3xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-3">
            <Badge tone="info">Status: {statusDescription}</Badge>
            <span>
              {status === 'TESTING' || status === 'PAUSED'
                ? `⏳ Testando lote ${progress.currentBatch}/${progress.batchesTotal} (${Math.min(100, Math.round((progress.processed / Math.max(progress.total || 1, 1)) * 100))}%)`
                : '✅ Pronto'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>⏱️ Tempo decorrido: {formatDuration(elapsed)}</span>
            <span>Estimado: {formatDuration(progress.estimatedCompletionMs ?? 0)}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
