import { useMemo, useState } from 'react';
import { FixedSizeList as List, ListChildComponentProps } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import { Filter, Search } from 'lucide-react';
import { useAppStore } from '../../store/appStore';
import { Badge } from '../Common/Badge';
import { formatNumber } from '../../utils/formatters';

const statusLabels: Record<string, string> = {
  all: 'Todos',
  valid: 'Válidos',
  invalid: 'Inválidos',
  suspicious: 'Suspeitos',
  untested: 'Não testados',
};

const riskLabels: Record<string, string> = {
  all: 'Todos os riscos',
  low: 'Baixo',
  medium: 'Médio',
  high: 'Alto',
};

export const ResultsTable = () => {
  const { details } = useAppStore((state) => state.results);

  const [statusFilter, setStatusFilter] = useState<keyof typeof statusLabels>('all');
  const [riskFilter, setRiskFilter] = useState<keyof typeof riskLabels>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = useMemo(() => {
    return details.filter((detail) => {
      const matchesStatus = statusFilter === 'all' || detail.status === statusFilter;
      const matchesRisk = riskFilter === 'all' || detail.riskLevel === riskFilter;
      const matchesSearch = searchTerm.length === 0 || detail.code.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesStatus && matchesRisk && matchesSearch;
    });
  }, [details, statusFilter, riskFilter, searchTerm]);

  const Row = ({ index, style }: ListChildComponentProps) => {
    const item = filtered[index];
    const tone: 'success' | 'danger' | 'warning' | 'neutral' =
      item.status === 'valid' ? 'success' : item.status === 'invalid' ? 'danger' : item.status === 'suspicious' ? 'warning' : 'neutral';
    return (
      <div
        style={style}
        className={`grid grid-cols-[1.2fr,0.7fr,0.7fr,0.9fr,1fr,0.6fr] items-center border-b border-slate-100 px-4 text-xs ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50'}`}
      >
        <span className="font-mono text-slate-600 truncate" title={item.code}>
          {item.code}
        </span>
        <span>
          <Badge tone={tone}>{item.status.toUpperCase()}</Badge>
        </span>
        <span className="text-slate-500">{item.attempts}</span>
        <span className="text-slate-500">{item.timeMs} ms</span>
        <span className="text-slate-500 truncate" title={item.reason ?? '--'}>
          {item.reason ?? '--'}
        </span>
        <span className="text-slate-500 capitalize">{item.riskLevel}</span>
      </div>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 text-sm text-slate-600">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-primary" />
          <span>Filtrar resultados</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as keyof typeof statusLabels)} className="rounded-full border border-slate-200 px-3 py-1.5">
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select value={riskFilter} onChange={(event) => setRiskFilter(event.target.value as keyof typeof riskLabels)} className="rounded-full border border-slate-200 px-3 py-1.5">
            {Object.entries(riskLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Buscar código"
              className="pl-8 pr-3 py-1.5 rounded-full border border-slate-200 text-xs"
            />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[1.2fr,0.7fr,0.7fr,0.9fr,1fr,0.6fr] items-center bg-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        <span>Código</span>
        <span>Status</span>
        <span>Tentativas</span>
        <span>Tempo (ms)</span>
        <span>Motivo da falha</span>
        <span>Risco</span>
      </div>
      <div className="h-72">
        <AutoSizer>
          {({ height, width }) => (
            <List height={height} width={width} itemSize={40} itemCount={filtered.length}>
              {Row}
            </List>
          )}
        </AutoSizer>
      </div>
      <div className="flex items-center justify-between px-5 py-4 text-xs text-slate-500 border-t border-slate-100">
        <span>Total exibido: {formatNumber(filtered.length)} códigos</span>
        <span>Página virtualizada - rolagem infinita habilitada</span>
      </div>
    </div>
  );
};
