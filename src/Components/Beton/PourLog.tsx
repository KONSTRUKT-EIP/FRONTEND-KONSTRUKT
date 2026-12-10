import React from 'react';
import type { BetonPour } from './metrics';
import { m3, shortDate } from './format';

interface PourLogProps {
  pours: BetonPour[];
}

const PourLog: React.FC<PourLogProps> = ({ pours }) => {
  const sorted = [...pours].sort((a, b) => b.date.getTime() - a.date.getTime());
  const total = pours.reduce((sum, p) => sum + (p.volume ?? 0), 0);

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-3 min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-base font-bold text-gray-900">Journal de coulage</h2>
        <span className="text-xs text-gray-500">Total {m3(total)}</span>
      </div>

      {sorted.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">Aucun coulage saisi.</p>
      ) : (
        <ul className="max-h-72 overflow-y-auto divide-y divide-gray-100">
          {sorted.map((pour) => (
            <li key={pour.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="w-10 shrink-0 text-xs text-gray-500">{shortDate(pour.date)}</span>
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  pour.volume === null ? 'border border-gray-400 bg-white' : 'bg-teal-600'
                }`}
                aria-hidden="true"
              />
              <span className="flex-1 truncate font-medium text-gray-800">{pour.label}</span>
              {pour.volume === null ? (
                <span className="shrink-0 text-xs text-gray-400">non saisi</span>
              ) : (
                <span className="shrink-0 font-semibold text-gray-900">{m3(pour.volume)}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default PourLog;
