import { useMemo } from 'react';
import { AlertOctagon, BarChart2, Flame, PieChart as PieChartIcon, ThermometerSun } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { StatCard } from '../Common/StatCard';
import { Badge } from '../Common/Badge';
import { formatDuration, formatNumber, formatPercentage } from '../../utils/formatters';
import { ResultsTable } from './ResultsTable';

const pieColors = ['#10B981', '#EF4444', '#FBBF24', '#CBD5F5'];

export const ResultsDashboard = () => {
  const { summary, attemptDistribution, timeline, heatmap, details } = useAppStore((state) => state.results);

  const pieData = useMemo(
    () => [
      { name: 'Válidos', value: summary.valid },
      { name: 'Inválidos', value: summary.invalid },
      { name: 'Suspeitos', value: summary.suspicious },
      { name: 'Não testados', value: summary.untested },
    ],
    [summary.valid, summary.invalid, summary.suspicious, summary.untested],
  );

  const heatmapMatrix = useMemo(() => {
    const matrix: number[][] = Array.from({ length: 6 }, () => Array(4).fill(0));
    heatmap.forEach((point) => {
      const row = Math.floor(point.hour / 4);
      const col = point.quarter;
      if (matrix[row] && typeof matrix[row][col] !== 'undefined') {
        matrix[row][col] += point.value;
      }
    });
    return matrix;
  }, [heatmap]);

  const anomalies = useMemo(() => {
    return [
      `Códigos duplicados detectados: ${formatNumber(summary.duplicatesDetected)}`,
      `Padrões de wordlist identificados: ${formatNumber(summary.wordlistPatterns)}`,
      `Possível brute force: ${formatNumber(summary.bruteForceAlerts)} tentativas críticas detectadas`,
      `Similaridade alta entre códigos: ${formatNumber(summary.similarPairs)} pares`,
    ];
  }, [summary]);

  return (
    <div className="space-y-6">
      <SectionCard
        title="Dashboard de resultados"
        subtitle="Resumo completo do teste com gráficos em tempo real, detecção de anomalias e estatísticas de performance."
        action={<Badge tone="success">Taxa de sucesso: {formatPercentage(summary.successRate)}</Badge>}
      >
        <div className="grid gap-5 xl:grid-cols-4">
          <StatCard label="✅ Válidos" value={`${formatNumber(summary.valid)} (${formatPercentage(summary.successRate)})`} tone="success" helper="Códigos aprovados" />
          <StatCard label="❌ Inválidos" value={formatNumber(summary.invalid)} tone="danger" helper="Falhas por formato ou regras" />
          <StatCard label="⚠️ Suspeitos" value={formatNumber(summary.suspicious)} tone="warning" helper="Padrões anômalos ou baixa entropia" />
          <StatCard label="⏳ Não testados" value={formatNumber(summary.untested)} tone="info" helper="Pulados ou cancelados" />
        </div>

        <div className="grid gap-5 lg:grid-cols-[1fr,1fr,1fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
              <PieChartIcon className="w-4 h-4 text-primary" /> Distribuição de resultados
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={4}>
                    {pieData.map((entry, index) => (
                      <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number, name) => [`${formatNumber(value)} códigos`, name as string]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
              <BarChart2 className="w-4 h-4 text-primary" /> Tentativas até sucesso
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attemptDistribution}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="attempt" stroke="#9CA3AF" tick={{ fontSize: 12 }} />
                  <YAxis stroke="#9CA3AF" tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip formatter={(value: number) => `${value} códigos`} />
                  <Bar dataKey="count" fill="#3B82F6" radius={6} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
              <Flame className="w-4 h-4 text-primary" /> Taxa de sucesso ao longo do tempo
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timeline}>
                  <defs>
                    <linearGradient id="successRate" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis
                    dataKey="timestamp"
                    stroke="#9CA3AF"
                    tickFormatter={(value: number) => new Date(value).toLocaleTimeString('pt-BR', { minute: '2-digit', second: '2-digit' })}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis stroke="#9CA3AF" tick={{ fontSize: 11 }} domain={[0, 100]} />
                  <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} labelFormatter={(value: number) => new Date(value).toLocaleTimeString('pt-BR')} />
                  <Area type="monotone" dataKey="successRate" stroke="#10B981" fillOpacity={1} fill="url(#successRate)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[2fr,1fr]">
          <ResultsTable />
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3 text-xs text-slate-500">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <AlertOctagon className="w-4 h-4 text-danger" /> Análise de anomalias
              </div>
              <ul className="space-y-2 list-disc list-inside">
                {anomalies.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <ThermometerSun className="w-4 h-4 text-warning" /> Heat map de performance
              </div>
              <div className="grid grid-cols-4 gap-2">
                {heatmapMatrix.map((row, rowIndex) => (
                  <div key={rowIndex} className="space-y-1">
                    <p className="text-[10px] text-slate-400">{`${rowIndex * 4}h - ${rowIndex * 4 + 3}h`}</p>
                    {row.map((value, colIndex) => {
                      const intensity = Math.min(1, value / (details.length / 6 || 1));
                      return (
                        <div
                          key={colIndex}
                          className="h-8 rounded-md"
                          style={{ backgroundColor: `rgba(59, 130, 246, ${0.1 + intensity * 0.9})` }}
                          title={`Valor ${value}`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-400">Escala de cores baseada em volume de sucessos por intervalo de 15 minutos.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2 text-xs text-slate-500">
              <p><strong>Tempo total:</strong> {formatDuration(summary.durationMs)}</p>
              <p>
                <strong>Códigos/segundo:</strong> {summary.throughput.toFixed(1)} • <strong>Tempo médio:</strong> {summary.averageMs.toFixed(2)}ms
              </p>
              <p>
                <strong>Requisições bloqueadas:</strong> {formatNumber(summary.blockedRequests)} • <strong>IPs bloqueados:</strong> {summary.blockedIps}
              </p>
            </div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
};
