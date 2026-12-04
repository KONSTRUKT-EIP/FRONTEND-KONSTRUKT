export type WorkforceTrade = 'MACON' | 'CHARPENTIER' | 'GRUTIER' | 'CARISTE' | 'COFFREUR' | 'FERAILLEUR' | 'AUTRE';

export interface ManpowerRecord {
  id: string;
  weekNumber: number;
  year: number;
  trade: WorkforceTrade;
  plannedHours: number;
  realizedHours: number;
  employees: number;
}

export interface ManpowerFormValues {
  weekNumber: number;
  year: number;
  trade: WorkforceTrade;
  plannedHours: number;
  realizedHours: number;
  employees: number;
}

export const WORKFORCE_TRADES: { value: WorkforceTrade; label: string }[] = [
  { value: 'MACON', label: 'Maçon' },
  { value: 'CHARPENTIER', label: 'Charpentier' },
  { value: 'GRUTIER', label: 'Grutier' },
  { value: 'CARISTE', label: 'Cariste' },
  { value: 'COFFREUR', label: 'Coffreur' },
  { value: 'FERAILLEUR', label: 'Ferailleur' },
  { value: 'AUTRE', label: 'Autre métier' },
];

export const WORKFORCE_TRADE_LABELS: Record<WorkforceTrade, string> = {
  MACON: 'Maçon',
  CHARPENTIER: 'Charpentier',
  GRUTIER: 'Grutier',
  CARISTE: 'Cariste',
  COFFREUR: 'Coffreur',
  FERAILLEUR: 'Ferailleur',
  AUTRE: 'Autre métier',
};

export function getIsoWeek(date = new Date()) {
  const copy = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = copy.getUTCDay() || 7;
  copy.setUTCDate(copy.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(copy.getUTCFullYear(), 0, 1));
  return Math.ceil((((copy.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

export function createEmptyManpowerForm(date = new Date()): ManpowerFormValues {
  return {
    weekNumber: getIsoWeek(date),
    year: date.getFullYear(),
    trade: 'MACON',
    plannedHours: 0,
    realizedHours: 0,
    employees: 1,
  };
}
