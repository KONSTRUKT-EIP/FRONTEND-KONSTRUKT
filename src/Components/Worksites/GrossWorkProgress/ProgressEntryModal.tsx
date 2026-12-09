import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  type ProgressCategory,
  type ProgressRecord,
  type ProgressRecordInput,
  type ProgressWorkItem,
} from '../../../Pages/Worksites/grossWorkProgress.types';

interface ProgressEntryModalProps {
  categories: ProgressCategory[];
  workItems: ProgressWorkItem[];
  initialWorkItemId?: string;
  record?: ProgressRecord | null;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (value: ProgressRecordInput) => void;
}

function dateKeyNow() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function openDatePicker(event: React.MouseEvent<HTMLInputElement>) {
  const input = event.currentTarget as HTMLInputElement & { showPicker?: () => void };
  try { input.showPicker?.(); } catch { /* Native picker may already be open. */ }
}

export default function ProgressEntryModal({ categories, workItems, initialWorkItemId, record, saving, error, onClose, onSave }: ProgressEntryModalProps) {
  const initialItem = workItems.find(item => item.id === (record?.workItemId ?? initialWorkItemId)) ?? workItems[0];
  const [categoryId, setCategoryId] = useState(initialItem?.categoryId ?? categories[0]?.id ?? '');
  const [workItemId, setWorkItemId] = useState(initialItem?.id ?? '');
  const [date, setDate] = useState(record?.date ?? dateKeyNow());
  const [planned, setPlanned] = useState(record ? String(record.planned) : '');
  const [actual, setActual] = useState(record?.actual === null || record?.actual === undefined ? '' : String(record.actual));
  const [comment, setComment] = useState(record?.comment ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);

  const availableItems = useMemo(() => workItems.filter(item => item.categoryId === categoryId), [categoryId, workItems]);
  const selectedItem = workItems.find(item => item.id === workItemId) ?? initialItem;
  const gap = planned !== '' && actual !== '' ? Number(actual) - Number(planned) : null;

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const plannedValue = Number(planned);
    const actualValue = actual === '' ? null : Number(actual);
    if (!workItemId || !date || !Number.isFinite(plannedValue) || plannedValue < 0 || (actualValue !== null && (!Number.isFinite(actualValue) || actualValue < 0))) {
      setValidationError('Vérifiez la date et les quantités saisies.');
      return;
    }
    onSave({ workItemId, date, planned: plannedValue, actual: actualValue, comment });
  };

  const inputClass = 'mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:bg-slate-100';

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" onMouseDown={event => event.target === event.currentTarget && !saving && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="progress-entry-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="progress-entry-title" className="text-2xl font-bold text-slate-900">{record ? 'Modifier le réel' : 'Saisir le réel'}</h2>
            <p className="mt-1 text-sm text-slate-500">Ajoutez les quantités prévues et réalisées pour un ouvrage et une journée.</p>
          </div>
          <button type="button" aria-label="Fermer" disabled={saving} onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-40"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {(validationError || error) && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{validationError || error}</p>}
          {workItems.length === 0 ? <p className="rounded-lg border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">Ajoutez d’abord une catégorie et un ouvrage pour pouvoir saisir le réel.</p> : <fieldset className="rounded-xl border border-slate-200 bg-slate-50/40 p-5">
            <legend className="px-1 text-base font-bold text-slate-900">Nouvelle valeur</legend>
            <p className="mb-4 text-sm text-slate-500">Tous les champs sont obligatoires sauf le réalisé et le commentaire.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">Catégorie
                <select required disabled={saving || Boolean(record)} value={categoryId} onChange={event => {
                  const nextCategoryId = event.target.value;
                  const nextItems = workItems.filter(item => item.categoryId === nextCategoryId);
                  setCategoryId(nextCategoryId);
                  setWorkItemId(nextItems[0]?.id ?? '');
                }} className={inputClass}>
                  {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Ouvrage
                <select required disabled={saving || Boolean(record)} value={workItemId} onChange={event => setWorkItemId(event.target.value)} className={inputClass}>
                  {availableItems.map((item: ProgressWorkItem) => <option key={item.id} value={item.id}>{item.name} ({item.unit})</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">Date
                <input required disabled={saving} type="date" value={date} onClick={openDatePicker} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} onChange={event => setDate(event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">Planning du jour ({selectedItem?.unit ?? 'ml'})
                <input required disabled={saving} type="number" min="0" step="0.01" value={planned} onChange={event => setPlanned(event.target.value)} placeholder="0" className={inputClass} />
                <span className="mt-1.5 block text-xs text-slate-400">Quantité prévue à cette date</span>
              </label>
              <label className="text-sm font-medium text-slate-700">Quantité réalisée ({selectedItem?.unit ?? 'ml'}) <span className="font-normal text-slate-400">(facultatif)</span>
                <input disabled={saving} type="number" min="0" step="0.01" value={actual} onChange={event => setActual(event.target.value)} placeholder="Non renseigné" className={inputClass} />
                <span className="mt-1.5 block text-xs text-slate-400">Unité : {selectedItem?.unit ?? 'ml'}</span>
              </label>
              <label className="text-sm font-medium text-slate-700">Écart avec le planning ({selectedItem?.unit ?? 'ml'})
                <input readOnly value={gap === null || !Number.isFinite(gap) ? '' : `${gap >= 0 ? '+' : ''}${gap.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} className={`${inputClass} bg-slate-100`} />
                <span className="mt-1.5 block text-xs text-slate-400">Calculé automatiquement</span>
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">Commentaire <span className="font-normal text-slate-400">(facultatif)</span>
                <input disabled={saving} value={comment} onChange={event => setComment(event.target.value)} placeholder="Ex. : coulage décalé en raison de la météo" className={inputClass} />
              </label>
            </div>
          </fieldset>}
          <div className="flex justify-end gap-3">
            <button type="button" disabled={saving} onClick={onClose} className="rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">Annuler</button>
            <button type="submit" disabled={saving || workItems.length === 0} className="rounded-lg bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:cursor-wait disabled:opacity-60">{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
