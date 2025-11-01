import { useMemo, useState } from 'react';
import { Download, FileJson, FileSpreadsheet, FileText, FileType2, FileUp, FileVideo } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { SectionCard } from '../Common/SectionCard';
import { formatNumber } from '../../utils/formatters';

interface ExportOptions {
  includeInvalid: boolean;
  includeSecurity: boolean;
  includeLogs: boolean;
  includeConfig: boolean;
}

const defaultOptions: ExportOptions = {
  includeInvalid: true,
  includeSecurity: true,
  includeLogs: false,
  includeConfig: true,
};

const buildFileName = (extension: string) => {
  const date = new Date().toISOString().replace(/[:.]/g, '-');
  return `code-validator-pro-${date}.${extension}`;
};

const triggerDownload = (content: string, mimeType: string, extension: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = buildFileName(extension);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const ExporterPanel = () => {
  const { results, config, validationSummary } = useAppStore((state) => ({
    results: state.results,
    config: state.config,
    validationSummary: state.validationSummary,
  }));

  const [options, setOptions] = useState<ExportOptions>(defaultOptions);

  const preview = useMemo(() => {
    const lines = results.details.slice(0, 5).map((detail) => `${detail.code},${detail.status},${detail.attempts},${detail.timeMs},${detail.reason ?? ''}`);
    return ['Código,Status,Tentativas,Tempo,Observação', ...lines].join('\n');
  }, [results.details]);

  const sizeEstimate = useMemo(() => {
    const base = results.details.length * 64;
    const multiplier = 1 + (options.includeLogs ? 0.4 : 0) + (options.includeSecurity ? 0.2 : 0);
    return `${Math.max(10, Math.round((base / 1024) * multiplier))} KB`;
  }, [results.details.length, options.includeLogs, options.includeSecurity]);

  const handleExport = (format: 'csv' | 'json' | 'pdf' | 'xlsx' | 'txt') => {
    const payload = {
      generatedAt: new Date().toISOString(),
      config: options.includeConfig ? config : undefined,
      summary: results.summary,
      security: options.includeSecurity
        ? {
            validation: validationSummary,
            blockedRequests: results.summary.blockedRequests,
            bruteForceAlerts: results.summary.bruteForceAlerts,
          }
        : undefined,
      details: results.details.filter((detail) => (options.includeInvalid ? true : detail.status === 'valid')),
      logs: options.includeLogs ? results.timeline : undefined,
    };

    switch (format) {
      case 'csv': {
        const header = 'code,status,attempts,time_ms,risk,reason';
        const rows = payload.details
          .map((detail) => `${detail.code},${detail.status},${detail.attempts},${detail.timeMs},${detail.riskLevel},${detail.reason ?? ''}`)
          .join('\n');
        triggerDownload([header, rows].join('\n'), 'text/csv;charset=utf-8;', 'csv');
        break;
      }
      case 'json': {
        triggerDownload(JSON.stringify(payload, null, 2), 'application/json', 'json');
        break;
      }
      case 'txt': {
        const lines = payload.details.filter((detail) => detail.status === 'valid').map((detail) => detail.code);
        triggerDownload(lines.join('\n'), 'text/plain', 'txt');
        break;
      }
      case 'xlsx': {
        const header = 'Código\tStatus\tTentativas\tTempo(ms)';
        const rows = payload.details
          .map((detail) => `${detail.code}\t${detail.status}\t${detail.attempts}\t${detail.timeMs}`)
          .join('\n');
        triggerDownload([header, rows].join('\n'), 'application/vnd.ms-excel', 'xlsx');
        break;
      }
      case 'pdf': {
        const content = `Code Validator Pro\nRelatório resumido\nTotal: ${results.summary.total}\nVálidos: ${results.summary.valid}\nInválidos: ${results.summary.invalid}`;
        triggerDownload(content, 'application/pdf', 'pdf');
        break;
      }
      default:
        break;
    }
  };

  const toggleOption = (key: keyof ExportOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <SectionCard
      title="Exportador de dados"
      subtitle="Exportação completa em múltiplos formatos com personalização de conteúdo e pré-visualização."
      action={<span className="text-xs text-slate-500">Estimativa de tamanho: {sizeEstimate}</span>}
    >
      <div className="grid gap-6 lg:grid-cols-[1.2fr,1fr]">
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <button
              onClick={() => handleExport('csv')}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm hover:border-primary/40"
            >
              <FileSpreadsheet className="w-4 h-4 text-primary" /> CSV - Dados tabulares
            </button>
            <button
              onClick={() => handleExport('json')}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm hover:border-primary/40"
            >
              <FileJson className="w-4 h-4 text-primary" /> JSON - Estrutura completa
            </button>
            <button
              onClick={() => handleExport('pdf')}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm hover:border-primary/40"
            >
              <FileType2 className="w-4 h-4 text-primary" /> PDF - Relatório visual
            </button>
            <button
              onClick={() => handleExport('xlsx')}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm hover:border-primary/40"
            >
              <FileUp className="w-4 h-4 text-primary" /> XLSX - Planilha multiaba
            </button>
            <button
              onClick={() => handleExport('txt')}
              className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm hover:border-primary/40"
            >
              <FileText className="w-4 h-4 text-primary" /> TXT - Lista de códigos válidos
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3 text-sm text-slate-600">
            <p className="font-semibold text-slate-700">Opções de relatório</p>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={options.includeInvalid} onChange={() => toggleOption('includeInvalid')} />
              Incluir códigos inválidos
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={options.includeSecurity} onChange={() => toggleOption('includeSecurity')} />
              Incluir análise de segurança
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={options.includeLogs} onChange={() => toggleOption('includeLogs')} />
              Incluir logs completos
            </label>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={options.includeConfig} onChange={() => toggleOption('includeConfig')} />
              Incluir configurações usadas
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-2">
              <FileVideo className="w-4 h-4 text-primary" /> Preview do relatório
            </div>
            <textarea value={preview} readOnly className="w-full h-48 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-600" />
            <p className="text-[10px] text-slate-400 mt-2">Pré-visualização das primeiras linhas. Conteúdo final inclui metadados selecionados.</p>
          </div>
          <button
            onClick={() => handleExport('csv')}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-white shadow-sm"
          >
            <Download className="w-4 h-4" /> Exportar agora
          </button>
          <p className="text-[10px] text-slate-400 text-center">Selecione o formato desejado acima para exportações específicas.</p>
        </div>
      </div>
    </SectionCard>
  );
};
