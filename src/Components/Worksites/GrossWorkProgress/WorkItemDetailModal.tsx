import React from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { type ProgressRecord, type ProgressWorkItem } from '../../../Pages/Worksites/grossWorkProgress.types';

interface WorkItemDetailModalProps {
  item: ProgressWorkItem;
  categoryName: string;
  records: ProgressRecord[];
  busyRecordId: string | null;
  onClose: () => void;
  onAddRecord: (workItemId: string) => void;
  onEditRecord: (record: ProgressRecord) => void;
  onDeleteRecord: (record: ProgressRecord) => void;
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('fr-FR');
}

export default function WorkItemDetailModal({ item, categoryName, records, busyRecordId, onClose, onAddRecord, onEditRecord, onDeleteRecord }: WorkItemDetailModalProps) {
  const itemRecords = records.filter(record => record.workItemId === item.id)
    .sort((left, right) => right.date.localeCompare(left.date));
  const actualTotal = itemRecords.reduce((sum, record) => sum + (record.actual ?? 0), 0);
  const progress = item.plannedTotal > 0 ? Math.min(100, actualTotal / item.plannedTotal * 100) : 0;
  const remaining = Math.max(0, item.plannedTotal - actualTotal);
  const formatQuantity = (value: number | null) => value === null ? '—' : `${value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} ${item.unit}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onMouseDown={event => event.target === event.currentTarget && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="work-item-detail-title" className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-violet-700">{categoryName}</p>
            <h2 id="work-item-detail-title" className="mt-1 text-xl font-bold text-slate-900">{item.name}</h2>
            <p className="mt-1 text-xs text-slate-500">Suivi journalier de l’avancement · {item.unit}</p>
          </div>
          <button type="button" aria-label="Fermer" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <article className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-[10px] font-semibold text-slate-500">Réalisé</p><p className="mt-1 text-lg font-bold text-slate-900">{formatQuantity(actualTotal)}</p></article>
          <article className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-[10px] font-semibold text-slate-500">Total prévu</p><p className="mt-1 text-lg font-bold text-slate-900">{formatQuantity(item.plannedTotal)}</p></article>
          <article className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-[10px] font-semibold text-slate-500">Reste à faire</p><p className="mt-1 text-lg font-bold text-slate-900">{formatQuantity(remaining)}</p></article>
        </div>

        <div className="mb-5">
          <div className="mb-1.5 flex justify-between text-[11px] font-semibold text-slate-600"><span>Avancement</span><span>{progress.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-violet-600" style={{ width: `${progress}%` }} /></div>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
            <div><h3 className="text-sm font-bold text-slate-900">Historique journalier</h3><p className="mt-0.5 text-xs text-slate-500">{itemRecords.length} saisie{itemRecords.length > 1 ? 's' : ''}</p></div>
            <button type="button" onClick={() => onAddRecord(item.id)} className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700"><Plus className="h-4 w-4" /> Saisir le réel</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-162.5 text-left text-xs">
              <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3">Date</th><th className="px-3 py-3">Planning</th><th className="px-3 py-3">Réel</th><th className="px-3 py-3">Écart</th><th className="px-3 py-3">Commentaire</th><th className="px-3 py-3 text-right">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {itemRecords.map(record => {
                  const gap = record.actual === null ? null : record.actual - record.planned;
                  const isBusy = busyRecordId === record.id;
                  return <tr key={record.id}>
                    <td className="px-4 py-3 font-medium text-slate-700">{formatDate(record.date)}</td>
                    <td className="px-3 py-3 text-slate-600">{formatQuantity(record.planned)}</td>
                    <td className="px-3 py-3 text-slate-600">{formatQuantity(record.actual)}</td>
                    <td className={`px-3 py-3 font-semibold ${gap === null ? 'text-slate-400' : gap >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>{gap === null ? '—' : `${gap >= 0 ? '+' : ''}${formatQuantity(gap)}`}</td>
                    <td className="max-w-56 truncate px-3 py-3 text-slate-500" title={record.comment}>{record.comment || '—'}</td>
                    <td className="px-3 py-3"><div className="flex justify-end gap-1">
                      <button type="button" aria-label="Modifier la saisie" disabled={Boolean(busyRecordId)} onClick={() => onEditRecord(record)} className="rounded-md p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"><Pencil className="h-4 w-4" /></button>
                      <button type="button" aria-label="Supprimer la saisie" disabled={Boolean(busyRecordId)} onClick={() => onDeleteRecord(record)} className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-40">{isBusy ? <span className="block h-4 w-4 animate-spin rounded-full border-2 border-red-300 border-t-red-700" /> : <Trash2 className="h-4 w-4" />}</button>
                    </div></td>
                  </tr>;
                })}
                {itemRecords.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Aucune saisie. Ajoutez le premier réalisé pour cet ouvrage.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <div className="mt-5 flex justify-end"><button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Fermer</button></div>
      </section>
    </div>
  );
}
