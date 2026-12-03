import type { Coverage } from '../../services/meshService';

export const euro = (value: number) =>
  value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const signedEuro = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${euro(Math.abs(value))}`;

export const tonnes = (value: number) =>
  `${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} T`;

export const signedTonnes = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${tonnes(Math.abs(value))}`;

// Prix à la tonne : sans décimales s'il est rond (380 €/T), sinon au centime (664,39 €/T)
export const perTonne = (value: number) =>
  `${value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} €/T`;

// Hachures rouges utilisées pour les panneaux restant à commander
export const TO_ORDER_HATCH = 'repeating-linear-gradient(135deg, #ef4444 0 3px, #fecaca 3px 6px)';

export const coverageChip: Record<Coverage, { label: string; className: string }> = {
  ORDERED: { label: 'Commandé', className: 'bg-gray-100 border-gray-200 text-gray-700' },
  NOT_ORDERED: { label: 'Non commandé', className: 'bg-white border-gray-300 text-gray-600' },
  PARTIAL: { label: 'À compléter', className: 'bg-yellow-100 border-yellow-300 text-yellow-800' },
};
