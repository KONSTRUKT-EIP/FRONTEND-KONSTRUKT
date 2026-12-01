// Formatage des volumes béton
export const m3 = (value: number, decimals: 'auto' | 'fixed' = 'auto') =>
  `${value.toLocaleString('fr-FR', {
    minimumFractionDigits: decimals === 'fixed' ? 2 : 0,
    maximumFractionDigits: 2,
  })} m³`;

export const signedM3 = (value: number, decimals: 'auto' | 'fixed' = 'fixed') =>
  `${value > 0 ? '+' : value < 0 ? '−' : ''}${m3(Math.abs(value), decimals)}`;

export const pct = (value: number) =>
  `${value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

export const shortDate = (date: Date) =>
  date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });

export const fullDate = (date: Date) =>
  date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });

// Hachures orange utilisées pour matérialiser le retard
export const LATE_HATCH = 'repeating-linear-gradient(135deg, #f97316 0 3px, #fed7aa 3px 6px)';

export const ratio = (value: number, total: number) => (total > 0 ? (value / total) * 100 : 0);
