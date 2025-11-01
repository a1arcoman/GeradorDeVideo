export const formatNumber = (value: number): string => {
  return new Intl.NumberFormat('pt-BR').format(value);
};

export const formatPercentage = (value: number, digits = 1): string => {
  if (Number.isNaN(value)) return '0%';
  return `${value.toFixed(digits)}%`;
};

export const formatDuration = (milliseconds: number): string => {
  if (milliseconds <= 0) return '0ms';
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const ms = milliseconds % 1000;

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }
  if (seconds > 0) {
    return `${seconds}s`;
  }
  return `${ms}ms`;
};

export const formatDateTime = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
};

export const formatRiskLabel = (risk: 'safe' | 'warning' | 'danger'): string => {
  switch (risk) {
    case 'warning':
      return '🟡 Suspeito';
    case 'danger':
      return '🔴 Muito Suspeito';
    default:
      return '🟢 Seguro';
  }
};
