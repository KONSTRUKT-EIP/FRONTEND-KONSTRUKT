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

export type ManpowerInput = Omit<ManpowerRecord, 'id'>;

export interface ManpowerFormValues {
  weekNumber: number | '';
  year: number | '';
  trade: WorkforceTrade | '';
  plannedHours: number | '';
  realizedHours: number | '';
  employees: number | '';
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

export function createEmptyManpowerForm(): ManpowerFormValues {
  return {
    weekNumber: '',
    year: '',
    trade: '',
    plannedHours: '',
    realizedHours: '',
    employees: '',
  };
}
