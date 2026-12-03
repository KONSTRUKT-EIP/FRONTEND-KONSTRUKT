import React from 'react';
import type { BetonOuvrage, BetonZone, Totals } from './metrics';
import ProgressTrack from './ProgressTrack';
import { m3, pct, ratio, signedM3 } from './format';

interface OuvrageTableProps {
  zones: BetonZone[];
  selectedZone: BetonZone;
  ouvrages: BetonOuvrage[];
  totals: Totals;
  onSelectZone: (zoneId: string) => void;
}

const dash = <span className="text-gray-400">—</span>;

const gapCell = (planned: number, poured: number) => {
  if (planned === 0 && poured === 0) return dash;
  const gap = poured - planned;
  return (
    <span className={`font-semibold ${gap < 0 ? 'text-red-600' : gap > 0 ? 'text-teal-700' : 'text-gray-600'}`}>
      {signedM3(gap)}
    </span>
  );
};

const OuvrageTable: React.FC<OuvrageTableProps> = ({ zones, selectedZone, ouvrages, totals, onSelectZone }) => (
  <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-4 min-w-0">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-gray-900">Détail des ouvrages</h2>
        <p className="text-xs text-gray-500">
          {totals.count} ouvrage{totals.count > 1 ? 's' : ''} · {m3(totals.market, 'fixed')} au marché
        </p>
      </div>
      <div className="flex flex-wrap rounded-lg bg-gray-100 p-1" role="tablist" aria-label="Zones">
        {zones.map((zone) => {
          const active = zone.id === selectedZone.id;
          return (
            <button
              key={zone.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectZone(zone.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {zone.label}
            </button>
          );
        })}
      </div>
    </div>

    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="border-b border-gray-200 text-left text-xs text-gray-500">
            <th className="py-2 pr-3 font-medium">Ouvrage</th>
            <th className="py-2 px-3 text-right font-medium">Quantité marché</th>
            <th className="py-2 px-3 text-right font-medium">Prévu à date</th>
            <th className="py-2 px-3 text-right font-medium">Coulé réel</th>
            <th className="py-2 px-3 text-right font-medium">Écart</th>
            <th className="py-2 pl-6 font-medium">Avancement</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {ouvrages.map((o) => (
            <tr key={o.id}>
              <td className="py-2.5 pr-3 font-semibold text-gray-800">{o.name}</td>
              <td className="py-2.5 px-3 text-right text-gray-700">{m3(o.market, 'fixed')}</td>
              <td className="py-2.5 px-3 text-right text-gray-700">
                {o.plannedToDate > 0 ? m3(o.plannedToDate, 'fixed') : dash}
              </td>
              <td className="py-2.5 px-3 text-right">
                {o.poured > 0 ? <span className="font-semibold text-teal-700">{m3(o.poured, 'fixed')}</span> : dash}
              </td>
              <td className="py-2.5 px-3 text-right">{gapCell(o.plannedToDate, o.poured)}</td>
              <td className="py-2.5 pl-6">
                <div className="flex items-center gap-4">
                  <ProgressTrack
                    market={o.market}
                    poured={o.poured}
                    plannedToDate={o.plannedToDate}
                    showLate={false}
                    showMarker
                  />
                  <span className="w-12 shrink-0 text-right text-xs text-gray-600">{pct(ratio(o.poured, o.market))}</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-gray-300 font-bold text-gray-900">
            <td className="py-3 pr-3">Total {selectedZone.label}</td>
            <td className="py-3 px-3 text-right">{m3(totals.market, 'fixed')}</td>
            <td className="py-3 px-3 text-right">{m3(totals.plannedToDate, 'fixed')}</td>
            <td className="py-3 px-3 text-right">{m3(totals.poured, 'fixed')}</td>
            <td className="py-3 px-3 text-right">{gapCell(totals.plannedToDate, totals.poured)}</td>
            <td className="py-3 pl-6 text-xs font-medium text-gray-600">{pct(ratio(totals.poured, totals.market))} coulé</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <ul className="flex flex-wrap gap-5 text-xs text-gray-500">
      <li className="flex items-center gap-1.5">
        <span className="h-2 w-4 rounded-full bg-teal-600" aria-hidden="true" /> Coulé réel
      </li>
      <li className="flex items-center gap-1.5">
        <span className="h-3 w-0.5 rounded bg-orange-500" aria-hidden="true" /> Prévu à date
      </li>
    </ul>
  </section>
);

export default OuvrageTable;
