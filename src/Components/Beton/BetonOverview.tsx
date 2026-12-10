import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { BetonPour, Totals } from './metrics';
import ProgressTrack from './ProgressTrack';
import { LATE_HATCH, fullDate, m3, pct, ratio, signedM3 } from './format';

interface BetonOverviewProps {
  totals: Totals;
  lastPour?: BetonPour;
  startedZones: string[];
}

const StatCard: React.FC<{ title: React.ReactNode; tone?: 'default' | 'danger'; children: React.ReactNode }> = ({
  title,
  tone = 'default',
  children,
}) => (
  <div className={`rounded-xl p-4 min-w-0 ${tone === 'danger' ? 'bg-red-50' : 'bg-gray-50'}`}>
    <p className={`text-xs font-medium ${tone === 'danger' ? 'text-red-700' : 'text-gray-600'}`}>{title}</p>
    {children}
  </div>
);

const BetonOverview: React.FC<BetonOverviewProps> = ({ totals, lastPour, startedZones }) => {
  const gap = totals.poured - totals.plannedToDate;
  const late = Math.max(0, -gap);
  const remaining = Math.max(0, totals.market - totals.poured);

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="flex flex-col justify-center gap-4 min-w-0">
        <div>
          <p className="text-sm font-medium text-gray-600">Avancement global du béton</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-4xl font-bold text-gray-900 tracking-tight">{m3(Math.round(totals.poured * 10) / 10)}</span>
            <span className="text-sm text-gray-600">
              coulés sur {m3(totals.market)} ·{' '}
              <span className="font-semibold text-gray-900">{pct(ratio(totals.poured, totals.market))}</span>
            </span>
          </p>
        </div>

        <ProgressTrack
          market={totals.market}
          poured={totals.poured}
          plannedToDate={totals.plannedToDate}
          showMarker
          height="h-3"
        />

        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" aria-hidden="true" /> Coulé réel · {m3(totals.poured)}
          </li>
          {late > 0 && (
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: LATE_HATCH }} aria-hidden="true" />
              Retard sur le prévu · {m3(late)}
            </li>
          )}
          <li className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 rounded bg-orange-500" aria-hidden="true" /> Prévu à date · {m3(totals.plannedToDate)}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-gray-200" aria-hidden="true" /> Reste à couler · {m3(remaining)}
          </li>
        </ul>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard title="Prévu à date">
          <p className="mt-1 text-xl font-bold text-gray-900">{m3(totals.plannedToDate)}</p>
          <p className="mt-1 text-xs text-gray-500">{pct(ratio(totals.plannedToDate, totals.market))} du marché</p>
        </StatCard>

        {gap < 0 ? (
          <StatCard
            tone="danger"
            title={
              <span className="flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> En retard
              </span>
            }
          >
            <p className="mt-1 text-xl font-bold text-red-600">{signedM3(gap)}</p>
            <p className="mt-1 text-xs text-gray-500">
              sur {totals.plannedCount} ouvrage{totals.plannedCount > 1 ? 's' : ''} prévu{totals.plannedCount > 1 ? 's' : ''} à date
            </p>
          </StatCard>
        ) : (
          <StatCard title="Écart au prévu">
            <p className="mt-1 text-xl font-bold text-teal-700">{signedM3(gap)}</p>
            <p className="mt-1 text-xs text-gray-500">en avance ou à l'heure</p>
          </StatCard>
        )}

        <StatCard title="Dernier coulage">
          <p className="mt-1 text-xl font-bold text-gray-900">{lastPour?.volume != null ? m3(lastPour.volume) : '—'}</p>
          <p className="mt-1 text-xs text-gray-500" title={lastPour?.label}>
            {lastPour ? `${fullDate(lastPour.date)} · ${lastPour.label}` : 'Aucun coulage saisi'}
          </p>
        </StatCard>

        <StatCard title="Ouvrages démarrés">
          <p className="mt-1 text-xl font-bold text-gray-900">
            {totals.started} / {totals.count}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {startedZones.length === 1
              ? `tous en ${startedZones[0]}`
              : startedZones.length > 1
                ? `sur ${startedZones.length} zones`
                : 'aucun ouvrage démarré'}
          </p>
        </StatCard>
      </div>
    </section>
  );
};

export default BetonOverview;
