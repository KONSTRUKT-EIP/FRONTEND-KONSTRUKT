import React, { useMemo, useState } from 'react';
import type { BetonPour } from './metrics';
import { sameDay, workingDays } from './metrics';
import { m3, shortDate } from './format';

interface DailyPoursChartProps {
  pours: BetonPour[];
  from: Date;
  to: Date;
}

interface DayData {
  date: Date;
  volume: number;
  // Coulages saisis sans volume ce jour-là
  unfilled: boolean;
  labels: string[];
}

const CHART_HEIGHT = 160;

const DailyPoursChart: React.FC<DailyPoursChartProps> = ({ pours, from, to }) => {
  const [hovered, setHovered] = useState<DayData | null>(null);

  const days = useMemo<DayData[]>(
    () =>
      workingDays(from, to).map((date) => {
        const dayPours = pours.filter((p) => sameDay(p.date, date));
        const volume = dayPours.reduce((total, p) => total + (p.volume ?? 0), 0);
        return {
          date,
          volume,
          unfilled: dayPours.length > 0 && dayPours.every((p) => p.volume === null),
          labels: [...new Set(dayPours.map((p) => p.label))],
        };
      }),
    [pours, from, to],
  );

  const maxVolume = Math.max(...days.map((d) => d.volume), 1);
  const axisMax = Math.ceil(maxVolume / 15) * 15;
  const ticks = Array.from({ length: axisMax / 15 + 1 }, (_, i) => axisMax - i * 15);
  const unfilledDays = days.filter((d) => d.unfilled).map((d) => shortDate(d.date));

  return (
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 flex flex-col gap-4 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-gray-900">Coulages journaliers</h2>
          <p className="text-xs text-gray-500">
            Volume coulé par jour ouvré, en m³ · du {shortDate(from)} au {shortDate(to)}
          </p>
        </div>
        <p className="rounded-md bg-gray-100 px-3 py-1.5 text-xs text-gray-600 min-h-7" aria-live="polite">
          {hovered
            ? `${shortDate(hovered.date)} · ${hovered.labels.join(', ') || 'Aucun coulage'} · ${
                hovered.unfilled ? 'non saisi' : m3(hovered.volume)
              }`
            : 'Survolez une barre pour le détail'}
        </p>
      </div>

      <div className="flex gap-2">
        {/* Axe vertical */}
        <div className="relative w-6 shrink-0 text-[10px] text-gray-400" style={{ height: CHART_HEIGHT }}>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${(1 - tick / axisMax) * 100}%` }}
            >
              {tick}
            </span>
          ))}
        </div>

        <div className="flex-1 min-w-0">
          <div className="relative" style={{ height: CHART_HEIGHT }}>
            {ticks.map((tick) => (
              <div
                key={tick}
                className={`absolute inset-x-0 border-t ${tick === 0 ? 'border-gray-300' : 'border-dashed border-gray-100'}`}
                style={{ top: `${(1 - tick / axisMax) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-end gap-[3px]">
              {days.map((day) => {
                const height = (day.volume / axisMax) * 100;
                const hasPour = day.volume > 0;
                return (
                  <div
                    key={day.date.toISOString()}
                    className="relative flex h-full flex-1 items-end justify-center"
                    onMouseEnter={() => setHovered(day)}
                    onMouseLeave={() => setHovered(null)}
                  >
                    {hasPour && (
                      <span
                        className="absolute text-[10px] font-semibold text-gray-700"
                        style={{ bottom: `calc(${height}% + 2px)` }}
                      >
                        {day.volume.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}
                      </span>
                    )}
                    <div
                      className={`w-full max-w-4 rounded-t-sm transition-opacity ${
                        hasPour ? 'bg-teal-600' : day.unfilled ? 'bg-gray-300' : ''
                      } ${hovered && hovered !== day ? 'opacity-60' : ''}`}
                      style={{ height: hasPour ? `${height}%` : day.unfilled ? 4 : 0 }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Axe horizontal : premier jour puis chaque lundi */}
          <div className="mt-1 flex gap-[3px] text-[10px] text-gray-400">
            {days.map((day, index) => (
              <span key={day.date.toISOString()} className="relative flex-1">
                {(index === 0 || day.date.getDay() === 1) && (
                  <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{shortDate(day.date)}</span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      {unfilledDays.length > 0 && (
        <p className="mt-2 text-xs text-gray-500">
          {unfilledDays.length > 1
            ? `Les ${unfilledDays.slice(0, -1).join(', ')} et ${unfilledDays.at(-1)} sont saisis sans volume dans le fichier.`
            : `Le ${unfilledDays[0]} est saisi sans volume dans le fichier.`}
        </p>
      )}
    </section>
  );
};

export default DailyPoursChart;
