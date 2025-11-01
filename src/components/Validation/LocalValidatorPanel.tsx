import { useMemo } from 'react';
import { BarChart3, Hash, Lock, ShieldAlert, ShieldCheck, ShieldEllipsis } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { StatCard } from '../Common/StatCard';
import { Badge } from '../Common/Badge';
import { formatNumber, formatPercentage, formatRiskLabel } from '../../utils/formatters';
import { getResultStatusText } from '../../utils/codeValidator';

export const LocalValidatorPanel = () => {
  const {
    config,
    validationSummary,
    validationDetails,
    updateFormatConfig,
  } = useAppStore((state) => ({
    config: state.config,
    validationSummary: state.validationSummary,
    validationDetails: state.validationDetails,
    updateFormatConfig: state.updateFormatConfig,
  }));

  const summaryText = useMemo(() => {
    if (!validationSummary) return 'Aguardando validação...';
    return getResultStatusText(validationSummary);
  }, [validationSummary]);

  const riskTone = validationSummary?.riskSignal === 'danger' ? 'danger' : validationSummary?.riskSignal === 'warning' ? 'warning' : 'success';

  const entropyAverage = useMemo(() => {
    if (validationDetails.length === 0) return 0;
    return (
      validationDetails.reduce((total, detail) => total + detail.entropy, 0) / validationDetails.length
    );
  }, [validationDetails]);

  const matrixData = useMemo(() => {
    const groups: Record<string, number> = {};
    validationDetails.forEach((detail) => {
      const key = `${detail.uniqueCharCount}`;
      groups[key] = (groups[key] ?? 0) + 1;
    });
    return Object.entries(groups)
      .slice(0, 8)
      .map(([unique, count]) => ({
        label: `${unique} únicos`,
        value: count,
      }));
  }, [validationDetails]);

  return (
    <SectionCard
      title="Validador Local"
      subtitle="Executamos auditoria no cliente: estrutura, entropia, caracteres e padrões suspeitos antes de qualquer requisição externa."
      action={<Badge tone={riskTone}>{formatRiskLabel(validationSummary?.riskSignal ?? 'safe')}</Badge>}
    >
      <div className="grid gap-6 lg:grid-cols-[1.1fr,1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-700">Parâmetros de formato</p>
                <p className="text-xs text-slate-500">Ajuste as regras de validação conforme os seus padrões internos.</p>
              </div>
              <Hash className="w-4 h-4 text-primary" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2">
                <span className="text-xs font-medium text-slate-500">Comprimento esperado</span>
                <input
                  type="number"
                  min={4}
                  max={64}
                  value={config.format.expectedLength}
                  onChange={(event) => updateFormatConfig({ expectedLength: Number(event.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-medium text-slate-500">Entropia mínima (bits)</span>
                <input
                  type="number"
                  min={1.5}
                  max={6}
                  step={0.1}
                  value={config.format.entropyThreshold}
                  onChange={(event) => updateFormatConfig({ entropyThreshold: Number(event.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm text-slate-600">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.format.allowLowercase}
                  onChange={(event) => updateFormatConfig({ allowLowercase: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Apenas minúsculas
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.format.allowUppercase}
                  onChange={(event) => updateFormatConfig({ allowUppercase: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Apenas maiúsculas
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.format.allowNumbers}
                  onChange={(event) => updateFormatConfig({ allowNumbers: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Números
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.format.allowSpecial}
                  onChange={(event) => updateFormatConfig({ allowSpecial: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Caracteres especiais
              </label>
            </div>
            <div className="rounded-xl bg-primary/5 border border-primary/20 px-4 py-3 text-xs text-primary">
              Padrão recomendado: minúsculas + números. Ajuste conforme regras internas de emissão.
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <ShieldCheck className="w-4 h-4 text-success" />
              Resultado geral da validação local
            </div>
            <Badge tone={riskTone}>{summaryText}</Badge>
            {validationSummary && (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Comprimento correto" value={`${formatNumber(validationSummary.validLength)} (${formatPercentage((validationSummary.validLength / validationSummary.total) * 100)})`} helper="Códigos aderentes ao tamanho alvo" tone="success" />
                <StatCard label="Caracteres válidos" value={`${formatNumber(validationSummary.validChars)}`} helper="Sem caracteres fora do padrão" tone="success" />
                <StatCard label="Entropia baixa" value={formatNumber(validationSummary.lowEntropy)} helper="Possíveis códigos previsíveis" tone="warning" />
                <StatCard label="Padrões suspeitos" value={formatNumber(validationSummary.suspicious)} helper="Sequências, repetição, wordlists" tone="danger" />
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <BarChart3 className="w-4 h-4 text-primary" />
              Entropia e randomicidade
            </div>
            <div className="grid gap-2 text-xs text-slate-500">
              <div className="flex items-center justify-between">
                <span>Média de entropia (Shannon)</span>
                <span className="font-semibold text-slate-700">{entropyAverage.toFixed(2)} bits</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${Math.min((entropyAverage / 6) * 100, 100)}%` }}
                />
              </div>
              <p>Valores abaixo de {config.format.entropyThreshold} bits são sinalizados como risco.</p>
            </div>
            <div className="grid gap-3">
              {matrixData.slice(0, 6).map((item) => (
                <div key={item.label} className="flex items-center justify-between text-xs text-slate-500">
                  <span>{item.label}</span>
                  <div className="flex items-center gap-3 w-2/3">
                    <div className="flex-1 h-2 rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-success"
                        style={{ width: `${Math.min((item.value / Math.max(validationDetails.length, 1)) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="w-12 text-right font-medium text-slate-600">{item.value}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <ShieldAlert className="w-4 h-4 text-danger" />
              Padrões suspeitos
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>• Sequências diretas (abc123, 987654) são automaticamente sinalizadas.</li>
              <li>• Repetições extensas (aaaa1111) elevam o risco para "Muito Suspeito".</li>
              <li>• Wordlists comuns detectadas: admin, test, promo, password.</li>
              <li>• Similaridade alta entre códigos gera alerta de possível lista negra.</li>
            </ul>
            <div className="rounded-xl bg-white border border-slate-200 p-4 text-xs text-slate-500 flex items-center gap-2">
              <ShieldEllipsis className="w-4 h-4 text-primary" />
              Utilize o modo "Simulação" para validar apenas formato sem consumir rate limit.
            </div>
          </div>

          {validationSummary && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 text-xs text-slate-500">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <Lock className="w-4 h-4 text-slate-500" />
                Análise adicional
              </div>
              <p>Duplicados detectados: {formatNumber(validationSummary.duplicates)} | Wordlists: {formatNumber(validationSummary.wordlistMatches)} | Similaridade alta: {formatNumber(validationSummary.similarityPairs)}</p>
              <p>Indicador de risco geral: {formatRiskLabel(validationSummary.riskSignal)}</p>
            </div>
          )}
        </div>
      </div>
    </SectionCard>
  );
};
