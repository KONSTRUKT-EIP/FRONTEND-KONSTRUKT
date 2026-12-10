// Types et indicateurs du suivi des coulages béton (données servies par /sites/:id/concrete)

export interface BetonZone {
  id: string;
  label: string;
}

export interface BetonOuvrage {
  id: string;
  zoneId: string;
  name: string;
  // Quantité prévue au marché (m³)
  market: number;
  // Volume qui aurait dû être coulé à la date de situation (m³)
  plannedToDate: number;
  // Volume réellement coulé (m³) : somme des coulages saisis sur l'ouvrage
  poured: number;
}

export interface BetonPour {
  id: string;
  date: Date;
  label: string;
  structureId: string | null;
  // null : coulage saisi sans volume
  volume: number | null;
}

export interface BetonDashboard {
  situationDate: Date;
  periodStart: Date;
  zones: BetonZone[];
  ouvrages: BetonOuvrage[];
  pours: BetonPour[];
}

// ---------- Indicateurs calculés ----------

export interface Totals {
  market: number;
  plannedToDate: number;
  poured: number;
  count: number;
  started: number;
  plannedCount: number;
}

const round2 = (value: number) => Math.round(value * 100) / 100;

export const computeTotals = (ouvrages: BetonOuvrage[]): Totals => {
  const totals = ouvrages.reduce(
    (acc, o) => ({
      market: acc.market + o.market,
      plannedToDate: acc.plannedToDate + o.plannedToDate,
      poured: acc.poured + o.poured,
      count: acc.count + 1,
      started: acc.started + (o.poured > 0 ? 1 : 0),
      plannedCount: acc.plannedCount + (o.plannedToDate > 0 ? 1 : 0),
    }),
    { market: 0, plannedToDate: 0, poured: 0, count: 0, started: 0, plannedCount: 0 },
  );
  return {
    ...totals,
    market: round2(totals.market),
    plannedToDate: round2(totals.plannedToDate),
    poured: round2(totals.poured),
  };
};

export type ZoneStatus = 'late' | 'ahead' | 'onTrack' | 'notStarted';

export const zoneStatus = (totals: Totals): ZoneStatus => {
  if (totals.poured === 0 && totals.plannedToDate === 0) return 'notStarted';
  const gap = totals.poured - totals.plannedToDate;
  if (gap < -0.005) return 'late';
  if (gap > 0.005) return 'ahead';
  return 'onTrack';
};

// Jours ouvrés (lundi → vendredi) entre deux dates incluses
export const workingDays = (from: Date, to: Date): Date[] => {
  const days: Date[] = [];
  const current = new Date(from);
  current.setHours(0, 0, 0, 0);
  while (current <= to) {
    const weekDay = current.getDay();
    if (weekDay !== 0 && weekDay !== 6) days.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return days;
};

export const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
