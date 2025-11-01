import type { AppConfig, CodeStatus, FormatConfig, RiskLevel, ValidationDetail, ValidationSummary } from '../types';

const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const NUMBERS = '0123456789';
const SPECIAL = '!@#$%^&*()-_=+[]{}|;:,.<>/?';

const WORDLIST_PATTERNS = ['admin', 'test', 'promo', 'discount', 'password', 'code', 'gift'];
const SEQUENTIAL_PATTERNS = ['0123456789', 'abcdefghijklmnopqrstuvwxyz'];

export const parseCodes = (input: string): string[] => {
  return Array.from(
    new Set(
      input
        .split(/\s|,|;/)
        .map((code) => code.trim())
        .filter((code) => code.length > 0),
    ),
  );
};

export const calculateEntropy = (code: string): number => {
  if (!code) return 0;
  const length = code.length;
  const frequencies: Record<string, number> = {};
  for (const char of code) {
    frequencies[char] = (frequencies[char] ?? 0) + 1;
  }

  return Object.values(frequencies).reduce((entropy, count) => {
    const probability = count / length;
    return entropy - probability * Math.log2(probability);
  }, 0);
};

const getAllowedCharacters = (config: FormatConfig): Set<string> => {
  let charset = '';
  if (config.allowLowercase) charset += LOWERCASE;
  if (config.allowUppercase) charset += UPPERCASE;
  if (config.allowNumbers) charset += NUMBERS;
  if (config.allowSpecial) charset += SPECIAL;
  return new Set(charset.split(''));
};

const extractSuspiciousPatterns = (code: string): string[] => {
  const patterns: string[] = [];

  if (/([a-zA-Z0-9])\1{3,}/.test(code)) {
    patterns.push('Repetição extrema');
  }

  for (const sequence of SEQUENTIAL_PATTERNS) {
    for (let i = 0; i <= sequence.length - 4; i++) {
      const fragment = sequence.slice(i, i + 4);
      if (code.toLowerCase().includes(fragment)) {
        patterns.push('Sequência detectada');
        break;
      }
    }
  }

  if (/^(.)\1+$/.test(code)) {
    patterns.push('Caracter único repetido');
  }

  for (const word of WORDLIST_PATTERNS) {
    if (code.toLowerCase().includes(word)) {
      patterns.push('Possível wordlist');
      break;
    }
  }

  return patterns;
};

const assessRiskLevel = (detail: Pick<ValidationDetail, 'lengthValid' | 'allowedCharsValid' | 'entropy' | 'suspiciousPatterns'>, config: FormatConfig): RiskLevel => {
  if (!detail.lengthValid || !detail.allowedCharsValid) {
    return 'high';
  }

  if (detail.entropy < config.entropyThreshold) {
    return 'medium';
  }

  if (detail.suspiciousPatterns.length > 0) {
    return 'medium';
  }

  return 'low';
};

const determineStatus = (detail: ValidationDetail, config: FormatConfig): CodeStatus => {
  if (!detail.lengthValid || !detail.allowedCharsValid) {
    return 'invalid';
  }

  if (detail.entropy < config.entropyThreshold || detail.suspiciousPatterns.length > 0) {
    return 'suspicious';
  }

  return 'valid';
};

const countWordlistMatches = (details: ValidationDetail[]): number => {
  return details.filter((detail) => detail.suspiciousPatterns.includes('Possível wordlist')).length;
};

const countSimilarityPairs = (groups: Map<string, string[]>): number => {
  let pairs = 0;
  groups.forEach((codes) => {
    if (codes.length <= 1) return;
    pairs += (codes.length * (codes.length - 1)) / 2;
  });
  return pairs;
};

const buildSimilarityGroups = (codes: string[]): Map<string, string[]> => {
  const groups = new Map<string, string[]>();
  codes.forEach((code) => {
    const key = code.slice(0, 4);
    const group = groups.get(key) ?? [];
    group.push(code);
    groups.set(key, group);
  });
  return groups;
};

export const validateCodes = (codes: string[], config: FormatConfig): { summary: ValidationSummary; details: ValidationDetail[] } => {
  const allowedChars = getAllowedCharacters(config);
  const duplicatesMap = new Map<string, number>();

  codes.forEach((code) => {
    duplicatesMap.set(code, (duplicatesMap.get(code) ?? 0) + 1);
  });

  const similarityGroups = buildSimilarityGroups(codes);

  const details: ValidationDetail[] = codes.map((code) => {
    const uniqueChars = new Set(code.split(''));
    const entropy = calculateEntropy(code);
    const suspiciousPatterns = extractSuspiciousPatterns(code);
    const lengthValid = code.length === config.expectedLength;
    const allowedCharsValid = code.split('').every((char) => allowedChars.has(char));
    const risk = assessRiskLevel({ lengthValid, allowedCharsValid, entropy, suspiciousPatterns }, config);
    const formatStatus = determineStatus({
      code,
      lengthValid,
      allowedCharsValid,
      entropy,
      suspiciousPatterns,
      risk,
      formatStatus: 'valid',
      uniqueCharCount: uniqueChars.size,
    }, config);

    return {
      code,
      lengthValid,
      allowedCharsValid,
      entropy,
      suspiciousPatterns,
      risk,
      formatStatus,
      uniqueCharCount: uniqueChars.size,
      similarityGroup: code.slice(0, 4),
    };
  });

  const summary: ValidationSummary = {
    total: codes.length,
    validLength: details.filter((detail) => detail.lengthValid).length,
    invalidLength: details.filter((detail) => !detail.lengthValid).length,
    validChars: details.filter((detail) => detail.allowedCharsValid).length,
    invalidChars: details.filter((detail) => !detail.allowedCharsValid).length,
    lowEntropy: details.filter((detail) => detail.entropy < config.entropyThreshold).length,
    suspicious: details.filter((detail) => detail.formatStatus === 'suspicious').length,
    duplicates: Array.from(duplicatesMap.values()).filter((count) => count > 1).length,
    similarityPairs: countSimilarityPairs(similarityGroups),
    wordlistMatches: countWordlistMatches(details),
    riskSignal: 'safe',
  };

  if (summary.invalidLength > 0 || summary.invalidChars > 0) {
    summary.riskSignal = 'danger';
  } else if (summary.lowEntropy > 0 || summary.suspicious > 0) {
    summary.riskSignal = 'warning';
  }

  return { summary, details };
};

export const getResultStatusText = (summary: ValidationSummary): string => {
  const validPercent = summary.total ? ((summary.total - summary.invalidLength - summary.invalidChars) / summary.total) * 100 : 0;
  const invalidCount = summary.invalidLength + summary.invalidChars;
  return `✅ ${summary.total - invalidCount} códigos válidos (${validPercent.toFixed(1)}%) | ❌ ${invalidCount} inválidos | ⚠️ ${summary.suspicious} suspeitos`;
};

export const combineConfig = (config: AppConfig): AppConfig => ({
  ...config,
  format: { ...config.format },
  rateLimit: { ...config.rateLimit },
  batch: { ...config.batch },
  parallel: { ...config.parallel },
  sandbox: { ...config.sandbox },
});
