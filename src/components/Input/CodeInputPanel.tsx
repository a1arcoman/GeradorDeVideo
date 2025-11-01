import { AlertTriangle, Loader2, Rocket, ShieldCheck, ShieldQuestion, Upload } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { Badge } from '../Common/Badge';

const modeOptions = [
  { value: 'quick', label: 'Rápido', description: 'Validação instantânea com mínimos controles de segurança.' },
  { value: 'secure', label: 'Seguro', description: 'Balanceia velocidade e segurança com verificações adicionais.' },
  { value: 'sandbox', label: 'Sandbox', description: 'Executa em ambiente isolado com dados simulados.' },
  { value: 'analysis', label: 'Análise Completa', description: 'Executa validação forense completa com auditoria.' },
];

export const CodeInputPanel = () => {
  const {
    inputCodes,
    parsedCodes,
    status,
    config,
    setInputCodes,
    updateConfig,
    updateRateLimitConfig,
    runLocalValidation,
  } = useAppStore((state) => ({
    inputCodes: state.inputCodes,
    parsedCodes: state.parsedCodes,
    status: state.status,
    config: state.config,
    setInputCodes: state.setInputCodes,
    updateConfig: state.updateConfig,
    updateRateLimitConfig: state.updateRateLimitConfig,
    runLocalValidation: state.runLocalValidation,
  }));

  const isValidating = status === 'VALIDATING';

  const selectedMode = modeOptions.find((mode) => mode.value === config.mode) ?? modeOptions[2];

  return (
    <SectionCard
      title="Formulário Principal"
      subtitle="Cole até 50.000 códigos de uma só vez. Aceitamos códigos separados por vírgula, quebra de linha ou espaço."
      action={
        <Badge tone="info">
          <Upload className="w-3.5 h-3.5" />
          {parsedCodes.length} códigos detectados
        </Badge>
      }
    >
      <div className="grid gap-6 xl:grid-cols-[1.2fr,1fr]">
        <div className="space-y-4">
          <label className="flex items-center justify-between text-sm font-semibold text-slate-700">
            Códigos promocionais
            <span className="text-xs font-normal text-slate-500">Máx. 100.000 códigos por teste</span>
          </label>
          <textarea
            value={inputCodes}
            onChange={(event) => setInputCodes(event.target.value)}
            placeholder="cole seus códigos aqui..."
            className="w-full h-64 rounded-2xl border border-slate-200 bg-slate-50/80 focus:bg-white px-4 py-4 text-sm font-mono leading-6 text-slate-700 shadow-inner focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <Badge tone="neutral">Separadores: vírgula, espaço, quebra de linha</Badge>
            <Badge tone="neutral">Duplicados são removidos automaticamente</Badge>
            <Badge tone="neutral">Suporte a importação de até 50k códigos</Badge>
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5 space-y-4">
            <div>
              <p className="text-sm font-semibold text-slate-700">Modo de teste</p>
              <p className="text-xs text-slate-500">Escolha o perfil ideal para o seu cenário.</p>
            </div>
            <div className="grid gap-3">
              {modeOptions.map((mode) => (
                <button
                  key={mode.value}
                  onClick={() => updateConfig({ mode: mode.value as typeof config.mode })}
                  className={`text-left rounded-2xl border p-4 transition shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/40 ${
                    selectedMode.value === mode.value ? 'border-primary/60 bg-primary/5' : 'border-slate-200 bg-white hover:border-primary/30'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-700">{mode.label}</p>
                      <p className="text-xs text-slate-500 mt-1">{mode.description}</p>
                    </div>
                    {selectedMode.value === mode.value && <ShieldCheck className="w-4 h-4 text-primary" />}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-2">
              <ShieldWarning className="w-4 h-4 text-warning" />
              <p className="text-sm font-semibold text-slate-700">Configurações avançadas</p>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <label className="space-y-2">
                <span className="text-xs font-medium text-slate-500">Delay entre requisições (segundos)</span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={config.delayBetweenRequests}
                  onChange={(event) => updateConfig({ delayBetweenRequests: Number(event.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-medium text-slate-500">Máximo de tentativas (retries)</span>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={config.rateLimit.maxRetries}
                  onChange={(event) => updateRateLimitConfig({ maxRetries: Number(event.target.value) })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </label>
              <label className="flex items-center gap-3 text-sm font-medium text-slate-600">
                <input
                  type="checkbox"
                  checked={config.rateLimit.testInBatch}
                  onChange={(event) => updateRateLimitConfig({ testInBatch: event.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                Testar em lote (50-100 códigos por vez)
              </label>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                <ShieldQuestion className="w-4 h-4 text-primary" />
                Habilite processamento em lote para ambientes sensíveis ou integrações críticas.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              {selectedMode.value === 'quick' && <Rocket className="w-4 h-4 text-success" />}
              {selectedMode.value === 'secure' && <ShieldCheck className="w-4 h-4 text-primary" />}
              {selectedMode.value === 'sandbox' && <ShieldQuestion className="w-4 h-4 text-warning" />}
              {selectedMode.value === 'analysis' && <ShieldWarning className="w-4 h-4 text-danger" />}
              <span>{selectedMode.description}</span>
            </div>
            <button
              type="button"
              onClick={runLocalValidation}
              className="inline-flex items-center gap-2 rounded-full bg-primary text-white px-5 py-2 text-sm font-semibold shadow-sm hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
              disabled={isValidating || parsedCodes.length === 0}
            >
              {isValidating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              Validar códigos
            </button>
          </div>
        </div>
      </div>
    </SectionCard>
  );
};
