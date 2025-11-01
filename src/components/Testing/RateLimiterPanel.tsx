import { useMemo } from 'react';
import { Activity, Gauge, Loader, Radio, ShieldOff, Timer } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { useRateLimit } from '../../hooks/useRateLimit';
import { formatDuration } from '../../utils/formatters';

export const RateLimiterPanel = () => {
  const { config, updateRateLimitConfig } = useAppStore((state) => ({
    config: state.config,
    updateRateLimitConfig: state.updateRateLimitConfig,
  }));

  const { timeline, baseDelay, nextRequestIn } = useRateLimit(config);

  const chartData = useMemo(
    () =>
      timeline.map((entry) => ({
        tentativa: `Tentativa ${entry.attempt}`,
        delay: Math.round(entry.delayMs / 1000),
        cumulativo: Math.round(entry.cumulativeMs / 1000),
      })),
    [timeline],
  );

  return (
    <SectionCard
      title="Controlador de taxa"
      subtitle="Configuração de rate limiting com backoff exponencial, jitter e simulação em tempo real."
      action={
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <Timer className="w-4 h-4 text-primary" />
          Próxima requisição em <span className="font-semibold text-slate-700">{formatDuration(nextRequestIn)}</span>
        </div>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[1.1fr,1fr]">
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Gauge className="w-4 h-4 text-primary" /> Requisições por minuto
              </span>
              <input
                type="range"
                min={1}
                max={600}
                value={config.rateLimit.requestsPerMinute}
                onChange={(event) => updateRateLimitConfig({ requestsPerMinute: Number(event.target.value) })}
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>1</span>
                <span className="font-semibold text-slate-700">{config.rateLimit.requestsPerMinute}</span>
                <span>600</span>
              </div>
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Loader className="w-4 h-4 text-primary" /> Delay inicial (ms)
              </span>
              <input
                type="range"
                min={100}
                max={5000}
                step={100}
                value={config.rateLimit.initialDelayMs}
                onChange={(event) => updateRateLimitConfig({ initialDelayMs: Number(event.target.value) })}
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>100</span>
                <span className="font-semibold text-slate-700">{config.rateLimit.initialDelayMs}ms</span>
                <span>5000</span>
              </div>
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Activity className="w-4 h-4 text-primary" /> Fator de backoff
              </span>
              <input
                type="range"
                min={1.5}
                max={3}
                step={0.1}
                value={config.rateLimit.backoffFactor}
                onChange={(event) => updateRateLimitConfig({ backoffFactor: Number(event.target.value) })}
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>1.5x</span>
                <span className="font-semibold text-slate-700">{config.rateLimit.backoffFactor.toFixed(1)}x</span>
                <span>3x</span>
              </div>
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Radio className="w-4 h-4 text-primary" /> Delay máximo (s)
              </span>
              <input
                type="range"
                min={10}
                max={300}
                step={5}
                value={config.rateLimit.maxDelaySeconds}
                onChange={(event) => updateRateLimitConfig({ maxDelaySeconds: Number(event.target.value) })}
              />
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>10</span>
                <span className="font-semibold text-slate-700">{config.rateLimit.maxDelaySeconds}s</span>
                <span>300</span>
              </div>
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between text-sm text-slate-600">
              <span className="font-semibold text-slate-700">Simulação de backoff exponencial</span>
              <span className="text-xs text-slate-500">Base: {formatDuration(baseDelay)}</span>
            </div>
            <div className="h-64 px-4 pt-4 pb-6">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="tentativa" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" unit="s" domain={[0, (dataMax: number) => Math.max(dataMax, 5)]} allowDecimals={false} />
                  <Tooltip formatter={(value: number) => `${value}s`} labelStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="delay" stroke="#3B82F6" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="cumulativo" stroke="#F97316" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
            <p className="font-semibold text-slate-700 mb-2">Proteção contra brute force</p>
            <p>Máx. tentativas por código: {config.rateLimit.maxAttemptsPerCode}. Após {config.rateLimit.blockAfterFailures} falhas consecutivas, bloqueamos o código por {config.rateLimit.blockWindowMinutes} minutos.</p>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <ShieldOff className="w-4 h-4 text-danger" /> Modos de proteção
            </div>
            <label className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-600">
              <div>
                <p className="font-semibold text-slate-700">Ativar jitter aleatório</p>
                <p className="text-xs text-slate-500">Reduz padrões previsíveis e evita bloqueio de IP.</p>
              </div>
              <input
                type="checkbox"
                checked={config.rateLimit.jitter}
                onChange={(event) => updateRateLimitConfig({ jitter: event.target.checked })}
                className="h-5 w-10 rounded-full border-slate-300 text-primary focus:ring-primary"
              />
            </label>
            <label className="flex items-center justify-between rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger">
              <div>
                <p className="font-semibold">Modo agressivo</p>
                <p className="text-xs opacity-80">600 req/min pode resultar em bloqueio. Use com cuidado.</p>
              </div>
              <input
                type="checkbox"
                checked={config.rateLimit.aggressiveMode}
                onChange={(event) => updateRateLimitConfig({ aggressiveMode: event.target.checked, requestsPerMinute: event.target.checked ? 600 : config.rateLimit.requestsPerMinute })}
                className="h-5 w-10 rounded-full border-danger/40 text-danger focus:ring-danger"
              />
            </label>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-500">
              Delay inicial: {config.rateLimit.initialDelayMs}ms • Delay máximo: {config.rateLimit.maxDelaySeconds}s • Intervalo base: {formatDuration(baseDelay)}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-4">
            <p className="text-sm font-semibold text-slate-700">Tabela de tentativas simuladas</p>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-100 text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2 text-left">Tentativa</th>
                    <th className="px-3 py-2 text-left">Delay esperado</th>
                    <th className="px-3 py-2 text-left">Delay acumulado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {chartData.slice(0, 6).map((row) => (
                    <tr key={row.tentativa} className="odd:bg-white even:bg-slate-50">
                      <td className="px-3 py-2 font-medium text-slate-600">{row.tentativa}</td>
                      <td className="px-3 py-2 text-slate-500">{row.delay}s</td>
                      <td className="px-3 py-2 text-slate-500">{row.cumulativo}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-xs text-slate-500 shadow-sm">
            <p className="font-semibold text-slate-700 mb-2">Contagem regressiva</p>
            <div className="h-2 rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min((1000 / Math.max(nextRequestIn, 1)) * 10, 100)}%` }} />
            </div>
            <p className="mt-2">Observação: countdown simulado considerando configuração atual e threads paralelos.</p>
          </div>
        </div>
      </div>
    </SectionCard>
  );
};
