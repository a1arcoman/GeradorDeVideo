import { useMemo } from 'react';
import { Cpu, Network, ShieldPlus, Zap } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { Badge } from '../Common/Badge';

export const ParallelExecutor = () => {
  const { threads, config, updateParallelConfig, results } = useAppStore((state) => ({
    threads: state.threads,
    config: state.config,
    updateParallelConfig: state.updateParallelConfig,
    results: state.results,
  }));

  const distribution = useMemo(() => {
    const counts = new Map<number, number>();
    results.details.forEach((detail) => {
      counts.set(detail.threadId, (counts.get(detail.threadId) ?? 0) + 1);
    });
    return threads.map((thread) => ({
      thread: `T${thread.id}`,
      load: counts.get(thread.id) ?? 0,
    }));
  }, [results.details, threads]);

  return (
    <SectionCard
      title="Executor paralelo"
      subtitle="Ajuste o nível de concorrência, acompanhe o balanceamento por thread e monitore o risco de bloqueio."
      action={<Badge tone="info">Threads ativos: {threads.length}</Badge>}
    >
      <div className="grid gap-6 lg:grid-cols-[1.1fr,1fr]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
            <label className="space-y-2 text-sm text-slate-600">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Número de threads paralelos</span>
              <input
                type="range"
                min={1}
                max={16}
                value={config.parallel.threads}
                onChange={(event) => updateParallelConfig({ threads: Number(event.target.value) })}
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>1</span>
                <span className="font-semibold text-slate-700">{config.parallel.threads}</span>
                <span>16</span>
              </div>
            </label>
            {config.parallel.threads > 8 && (
              <div className="rounded-xl bg-warning/10 border border-warning/40 px-4 py-3 text-xs text-warning flex items-center gap-2">
                <ShieldPlus className="w-4 h-4" /> Alta concorrência pode resultar em bloqueio de IP. Considere ativar jitter e reduzir requisições por minuto.
              </div>
            )}
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={config.parallel.intelligentDistribution}
                onChange={(event) => updateParallelConfig({ intelligentDistribution: event.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
              />
              Distribuição inteligente de carga
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-semibold text-slate-700 mb-4">Monitoramento em tempo real</p>
            <div className="space-y-3">
              {threads.map((thread) => (
                <div
                  key={thread.id}
                  className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
                    thread.status === 'success'
                      ? 'border-success/30 bg-success/10 text-success'
                      : thread.status === 'failure'
                      ? 'border-danger/30 bg-danger/10 text-danger'
                      : thread.status === 'testing'
                      ? 'border-warning/30 bg-warning/10 text-warning'
                      : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Badge tone={thread.status === 'failure' ? 'danger' : thread.status === 'success' ? 'success' : thread.status === 'testing' ? 'warning' : 'neutral'}>
                      Thread {thread.id}
                    </Badge>
                    <span>{thread.code ?? 'Aguardando tarefa'}</span>
                  </div>
                  <span>{thread.lastDuration ? `${thread.lastDuration}ms` : '--'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-4">
          <p className="text-sm font-semibold text-slate-700">Distribuição de carga</p>
          <div className="h-64 rounded-xl bg-white border border-slate-200 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="thread" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="load" fill="#3B82F6" radius={6} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 text-xs text-slate-500 space-y-2">
            <p className="font-semibold text-slate-700 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-primary" /> Inteligência de balanceamento
            </p>
            <p className="flex items-center gap-2"><Network className="w-4 h-4 text-primary" /> Distribuímos códigos considerando entropia e risco para paralelizar com segurança.</p>
            <p className="flex items-center gap-2"><Zap className="w-4 h-4 text-warning" /> Threads ociosos são priorizados. Ajuste o volume conforme SLA desejado.</p>
          </div>
        </div>
      </div>
    </SectionCard>
  );
};
