export const WORKFORCE_TRADES = [
  { key: 'BANCHEUR', label: 'Bancheur' },
  { key: 'COFFREUR', label: 'Coffreur' },
  { key: 'TRACEUR', label: 'Traceur' },
  { key: 'GRUTIER', label: 'Grutier' },
  { key: 'FINISSEUR_BY', label: 'Finisseur BY' },
  { key: 'TRAFFIC', label: 'MO + Homme trafic' },
] as const;

export const WORKFORCE_SUBCONTRACTORS = [
  { key: 'PFM', label: 'PFM (coulage)' },
  { key: 'TPM', label: 'TPM (coffrage)' },
  { key: 'STEEL_POSE', label: 'Steel Pose (ferrailleur)' },
  { key: 'BENTIN', label: 'BENTIN (élec.)' },
  { key: 'LIK', label: 'LIK (plomberie)' },
] as const;

export type WorkforceCount = number | null;

export interface WorkforceEntry {
  id: string;
  profession: string;
  provider: string;
  planned: WorkforceCount;
  actual: WorkforceCount;
}

export interface ManpowerDayInput {
  date: string;
  entries: WorkforceEntry[];
}

export interface ManpowerDay extends ManpowerDayInput {
  id: string;
}

export function createEmptyWorkforceEntry(): WorkforceEntry {
  return {
    id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    profession: '',
    provider: '',
    planned: null,
    actual: null,
  };
}

export function createEmptyManpowerDay(date = ''): ManpowerDayInput {
  return { date, entries: [createEmptyWorkforceEntry()] };
}
