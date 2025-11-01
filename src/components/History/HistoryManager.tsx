import { useMemo, useState } from 'react';
import { Clock, FolderMinus, Heart, History as HistoryIcon, Star, Trash2 } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { Badge } from '../Common/Badge';
import { formatDateTime, formatNumber, formatPercentage } from '../../utils/formatters';

export const HistoryManager = () => {
  const {
    history,
    savingHistory,
    toggleHistorySaving,
    removeHistoryEntry,
    toggleFavoriteHistory,
    renameHistoryEntry,
    loadHistoryEntry,
    clearHistory,
  } = useAppStore((state) => ({
    history: state.history,
    savingHistory: state.savingHistory,
    toggleHistorySaving: state.toggleHistorySaving,
    removeHistoryEntry: state.removeHistoryEntry,
    toggleFavoriteHistory: state.toggleFavoriteHistory,
    renameHistoryEntry: state.renameHistoryEntry,
    loadHistoryEntry: state.loadHistoryEntry,
    clearHistory: state.clearHistory,
  }));

  const [showFavorites, setShowFavorites] = useState(false);

  const items = useMemo(() => {
    const sorted = [...history].sort((a, b) => b.timestamp - a.timestamp);
    return showFavorites ? sorted.filter((item) => item.favorite) : sorted;
  }, [history, showFavorites]);

  return (
    <SectionCard
      title="Histórico de testes"
      subtitle="Armazene até 50 testes, favorite execuções críticas, renomeie e recarregue resultados instantaneamente."
      action={
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={savingHistory} onChange={(event) => toggleHistorySaving(event.target.checked)} />
            Salvar automaticamente
          </label>
          <button
            onClick={() => clearHistory()}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-500 hover:border-danger/40 hover:text-danger"
          >
            <FolderMinus className="w-3.5 h-3.5" /> Limpar histórico
          </button>
        </div>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <HistoryIcon className="w-4 h-4 text-primary" /> {formatNumber(history.length)} testes armazenados (limite 50)
        </div>
        <label className="flex items-center gap-2 text-xs text-slate-500">
          <input type="checkbox" checked={showFavorites} onChange={(event) => setShowFavorites(event.target.checked)} />
          Mostrar apenas favoritos
        </label>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {items.map((item) => (
          <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-700">{item.name}</p>
                <p className="text-xs text-slate-500">{formatDateTime(item.timestamp)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => toggleFavoriteHistory(item.id)} className={`rounded-full border px-2 py-1 ${item.favorite ? 'border-warning/40 bg-warning/10 text-warning' : 'border-slate-200 text-slate-500'}`}>
                  {item.favorite ? <Star className="w-4 h-4" /> : <Heart className="w-4 h-4" />}
                </button>
                <button onClick={() => removeHistoryEntry(item.id)} className="rounded-full border border-danger/40 bg-danger/10 px-2 py-1 text-danger">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs text-slate-500">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                Total: {formatNumber(item.results.summary.total)}
              </div>
              <div className="rounded-xl bg-success/10 border border-success/30 px-3 py-2 text-success">
                Sucesso: {formatPercentage(item.results.summary.successRate)}
              </div>
              <div className="rounded-xl bg-warning/10 border border-warning/30 px-3 py-2 text-warning">
                Suspeitos: {formatNumber(item.results.summary.suspicious)}
              </div>
              <div className="rounded-xl bg-danger/10 border border-danger/30 px-3 py-2 text-danger">
                Bloqueios: {formatNumber(item.results.summary.blockedRequests)}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Badge tone="info">Modo: {item.config.mode}</Badge>
              <Badge tone="neutral">Batch: {item.config.batch.batchSize}</Badge>
              <Badge tone="neutral">Threads: {item.config.parallel.threads}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <button
                onClick={() => loadHistoryEntry(item.id)}
                className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-primary"
              >
                <Clock className="w-3.5 h-3.5" /> Recarregar resultado
              </button>
              <button
                onClick={() => {
                  const name = window.prompt('Renomear teste', item.name);
                  if (name) {
                    renameHistoryEntry(item.id, name);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-slate-500"
              >
                Renomear
              </button>
              <button
                onClick={() => loadHistoryEntry(item.id)}
                className="inline-flex items-center gap-1 rounded-full border border-success/40 bg-success/10 px-3 py-1.5 text-success"
              >
                Duplicar teste
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center text-sm text-slate-500">
            Nenhum teste salvo ainda. Execute sua primeira validação para construir o histórico.
          </div>
        )}
      </div>
    </SectionCard>
  );
};
