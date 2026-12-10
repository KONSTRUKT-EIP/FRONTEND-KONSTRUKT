import React from 'react';
import { type ProgressCategory, type ProgressRecord, type ProgressWorkItem } from '../../../Pages/Worksites/grossWorkProgress.types';

interface ProgressSummaryProps {
  categories: ProgressCategory[];
  workItems: ProgressWorkItem[];
  records: ProgressRecord[];
}

const units = [
  { unit: 'ml', label: 'Avancement linéaire' },
  { unit: 'm²', label: 'Avancement surfaces' },
  { unit: 'U', label: 'Avancement unités' },
] as const;

function getActualForItem(itemId: string, records: ProgressRecord[]) {
  return records.filter(record => record.workItemId === itemId)
    .reduce((sum, record) => sum + (record.actual ?? 0), 0);
}

export default function ProgressSummary({ categories, workItems, records }: ProgressSummaryProps) {
  return (
    <section aria-label="Avancement par unité" className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
      {units.map(({ unit, label }) => {
        const items = workItems.filter(item => item.unit === unit);
        const plannedTotal = items.reduce((sum, item) => sum + item.plannedTotal, 0);
        const actualTotal = items.reduce((sum, item) => sum + getActualForItem(item.id, records), 0);
        const progress = plannedTotal > 0 ? Math.min(100, actualTotal / plannedTotal * 100) : 0;
        return (
          <article key={unit} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{actualTotal.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} <span className="text-sm font-semibold text-slate-500">{unit}</span></p>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${progress}%` }} /></div>
            <p className="mt-1.5 text-[11px] text-slate-500">{progress.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % · sur {plannedTotal.toLocaleString('fr-FR')} {unit} · {items.length} ouvrage{items.length > 1 ? 's' : ''}</p>
          </article>
        );
      })}
      <p className="sr-only">{categories.length} catégories d’ouvrages configurées.</p>
    </section>
  );
}
