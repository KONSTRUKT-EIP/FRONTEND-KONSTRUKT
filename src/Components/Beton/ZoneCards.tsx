import React from 'react';
import type { BetonZone, Totals, ZoneStatus } from './metrics';
import { zoneStatus } from './metrics';
import ProgressTrack from './ProgressTrack';
import { m3 } from './format';

interface ZoneCardsProps {
  zones: { zone: BetonZone; totals: Totals }[];
  selectedId: string;
  onSelect: (zoneId: string) => void;
}

const statusConfig: Record<ZoneStatus, { label: string; className: string }> = {
  late: { label: 'En retard', className: 'bg-red-50 text-red-700' },
  ahead: { label: 'En avance', className: 'bg-teal-50 text-teal-700' },
  onTrack: { label: 'À l’heure', className: 'bg-teal-50 text-teal-700' },
  notStarted: { label: 'Pas démarré', className: 'bg-gray-100 text-gray-600' },
};

const ZoneCards: React.FC<ZoneCardsProps> = ({ zones, selectedId, onSelect }) => (
  <section aria-labelledby="zones-title">
    <h2 id="zones-title" className="mb-3 text-sm font-semibold text-gray-800">
      Avancement par zone
    </h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {zones.map(({ zone, totals }) => {
        const status = statusConfig[zoneStatus(totals)];
        const selected = zone.id === selectedId;
        return (
          <button
            key={zone.id}
            type="button"
            onClick={() => onSelect(zone.id)}
            aria-pressed={selected}
            className={`text-left bg-white rounded-xl p-4 flex flex-col gap-2 transition-colors ${
              selected ? 'border-2 border-teal-600 shadow-sm' : 'border border-gray-100 shadow-sm hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-gray-800 truncate">{zone.label}</span>
              <span className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${status.className}`}>
                {status.label}
              </span>
            </div>
            <p className="text-xl font-bold text-gray-900">{m3(totals.market, 'fixed')}</p>
            <ProgressTrack market={totals.market} poured={totals.poured} plannedToDate={totals.plannedToDate} />
            <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
              <span>Coulé {m3(totals.poured, 'fixed')}</span>
              <span>
                {totals.started} / {totals.count} ouvrages démarrés
              </span>
            </div>
          </button>
        );
      })}
    </div>
  </section>
);

export default ZoneCards;
