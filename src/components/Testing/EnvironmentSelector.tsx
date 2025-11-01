import { useState } from 'react';
import { AlertTriangle, FlaskConical, Layers, Rocket } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { Badge } from '../Common/Badge';

const sandboxDatasets = [
  { id: 'balanced', label: '100 códigos válidos, 50 inválidos' },
  { id: 'fraud', label: 'Padrões de fraude conhecidos' },
  { id: 'duplicates', label: 'Códigos duplicados e malformados' },
] as const;

export const EnvironmentSelector = () => {
  const { sandbox, updateSandboxConfig } = useAppStore((state) => ({
    sandbox: state.config.sandbox,
    updateSandboxConfig: state.updateSandboxConfig,
  }));

  const [productionConfirmation, setProductionConfirmation] = useState('');

  const handleEnvironmentChange = (environment: typeof sandbox.environment) => {
    if (environment === 'production' && !sandbox.productionConfirmed) {
      return;
    }
    updateSandboxConfig({ environment });
  };

  return (
    <SectionCard
      title="Seletor de ambiente"
      subtitle="Escolha o ambiente de execução e carregue presets de sandbox para validar com segurança."
      action={<Badge tone={sandbox.environment === 'production' ? 'danger' : sandbox.environment === 'sandbox' ? 'info' : 'success'}>Modo: {sandbox.environment.toUpperCase()}</Badge>}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <label className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition ${sandbox.environment === 'production' ? 'border-danger bg-danger/5' : 'border-slate-200 hover:border-primary/40'}`}>
              <input
                type="radio"
                name="environment"
                value="production"
                checked={sandbox.environment === 'production'}
                onChange={() => handleEnvironmentChange('production')}
                className="mt-1"
              />
              <div>
                <p className="text-sm font-semibold text-danger flex items-center gap-2">
                  <Rocket className="w-4 h-4" /> 🚀 PRODUÇÃO
                </p>
                <p className="text-xs text-danger/80">Usará recursos reais. Requer confirmação explícita.</p>
              </div>
            </label>
            <label className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition ${sandbox.environment === 'sandbox' ? 'border-primary bg-primary/5' : 'border-slate-200 hover:border-primary/40'}`}>
              <input
                type="radio"
                name="environment"
                value="sandbox"
                checked={sandbox.environment === 'sandbox'}
                onChange={() => handleEnvironmentChange('sandbox')}
                className="mt-1"
              />
              <div>
                <p className="text-sm font-semibold text-primary flex items-center gap-2">
                  <FlaskConical className="w-4 h-4" /> 🔬 SANDBOX
                </p>
                <p className="text-xs text-slate-500">Ambiente isolado seguro com respostas simuladas.</p>
              </div>
            </label>
            <label className={`flex items-center gap-3 rounded-2xl border px-4 py-3 transition ${sandbox.environment === 'simulation' ? 'border-success bg-success/5' : 'border-slate-200 hover:border-primary/40'}`}>
              <input
                type="radio"
                name="environment"
                value="simulation"
                checked={sandbox.environment === 'simulation'}
                onChange={() => handleEnvironmentChange('simulation')}
                className="mt-1"
              />
              <div>
                <p className="text-sm font-semibold text-success flex items-center gap-2">
                  <Layers className="w-4 h-4" /> ⚙️ SIMULAÇÃO
                </p>
                <p className="text-xs text-slate-500">Apenas validação local de formato, processamento instantâneo.</p>
              </div>
            </label>
          </div>
          {sandbox.environment === 'production' && !sandbox.productionConfirmed && (
            <div className="rounded-2xl border border-danger/40 bg-danger/10 p-5 space-y-3 text-xs text-danger">
              <div className="flex items-center gap-2 text-danger font-semibold">
                <AlertTriangle className="w-4 h-4" /> ⚠️ Você está no modo PRODUÇÃO. Confirme que tem autorização para testar estes códigos.
              </div>
              <input
                type="text"
                placeholder="Digite CONFIRMAR PRODUÇÃO"
                value={productionConfirmation}
                onChange={(event) => setProductionConfirmation(event.target.value)}
                className="w-full rounded-lg border border-danger/50 bg-white px-3 py-2 text-danger focus:outline-none focus:ring-2 focus:ring-danger"
              />
              <button
                type="button"
                disabled={productionConfirmation.toUpperCase() !== 'CONFIRMAR PRODUÇÃO'}
                onClick={() => {
                  updateSandboxConfig({ productionConfirmed: true, environment: 'production' });
                  setProductionConfirmation('');
                }}
                className="inline-flex items-center justify-center rounded-full bg-danger px-4 py-2 text-white font-semibold disabled:opacity-50"
              >
                Confirmar produção
              </button>
            </div>
          )}
          {sandbox.environment === 'production' && sandbox.productionConfirmed && (
            <div className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-xs text-danger">
              Ambiente de produção confirmado. Monitoramento reforçado e logs completos ativados.
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
            <p className="text-sm font-semibold text-slate-700">Presets de sandbox</p>
            <div className="grid gap-3">
              {sandboxDatasets.map((dataset) => (
                <button
                  key={dataset.id}
                  onClick={() => updateSandboxConfig({ dataset: dataset.id })}
                  className={`rounded-2xl border px-4 py-3 text-left text-sm transition ${sandbox.dataset === dataset.id ? 'border-primary bg-primary/10 text-primary' : 'border-slate-200 hover:border-primary/40 text-slate-600'}`}
                >
                  {dataset.label}
                </button>
              ))}
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-500">
              Dados simulados para fins de demonstração. Ideal para mostrar comportamento em pitches ou auditorias sem expor sistemas reais.
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-xs text-slate-500 space-y-2">
            <p className="font-semibold text-slate-700">Disclaimer</p>
            <p>Em modo sandbox, nenhum dado é persistido. Em produção, habilitamos criptografia de ponta a ponta, rate limiting agressivo e limpeza em 24 horas.</p>
            <p>Limite máximo por teste: 100.000 códigos. Bloqueio após 10 falhas consecutivas por 60 minutos.</p>
          </div>
        </div>
      </div>
    </SectionCard>
  );
};
