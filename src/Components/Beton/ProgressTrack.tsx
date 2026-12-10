import React from 'react';
import { LATE_HATCH, ratio } from './format';

interface ProgressTrackProps {
  market: number;
  poured: number;
  plannedToDate: number;
  // Affiche la portion en retard (hachures) entre le coulé et le prévu
  showLate?: boolean;
  // Affiche un repère vertical au niveau du prévu à date
  showMarker?: boolean;
  height?: string;
}

// Barre d'avancement : coulé réel (vert), retard (hachures), repère du prévu à date
const ProgressTrack: React.FC<ProgressTrackProps> = ({
  market,
  poured,
  plannedToDate,
  showLate = true,
  showMarker = false,
  height = 'h-1.5',
}) => {
  const pouredPct = Math.min(100, ratio(poured, market));
  const plannedPct = Math.min(100, ratio(plannedToDate, market));
  const latePct = showLate ? Math.max(0, plannedPct - pouredPct) : 0;
  // Une valeur non nulle reste visible même si elle est très faible
  const visible = (value: number, real: number) => (real > 0 ? Math.max(value, 0.8) : 0);

  return (
    <div className={`relative w-full rounded-full bg-gray-200 ${height}`} aria-hidden="true">
      <div className="absolute inset-0 flex overflow-hidden rounded-full">
        <div className="h-full bg-teal-600" style={{ width: `${visible(pouredPct, poured)}%` }} />
        {latePct > 0 && <div className="h-full" style={{ width: `${visible(latePct, latePct)}%`, background: LATE_HATCH }} />}
      </div>
      {showMarker && plannedToDate > 0 && (
        <div
          className="absolute -top-1 -bottom-1 w-0.5 rounded bg-orange-500"
          style={{ left: `calc(${plannedPct}% - 1px)` }}
        />
      )}
    </div>
  );
};

export default ProgressTrack;
