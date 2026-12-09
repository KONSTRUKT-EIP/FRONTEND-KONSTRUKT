import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import {
  createEmptyWorkforceEntry,
  type ManpowerDayInput,
  type WorkforceEntry,
} from '../../../Pages/Worksites/manpower.types';

interface Props {
  siteName: string;
  initialValues: ManpowerDayInput;
  isEditing: boolean;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: ManpowerDayInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}

function showDatePicker(event: React.MouseEvent<HTMLInputElement>) {
  const input = event.currentTarget as HTMLInputElement & { showPicker?: () => void };
  try { input.showPicker?.(); } catch { /* The browser may already have opened its native picker. */ }
}

function count(value: number | null) {
  return value ?? 0;
}

export default function ManpowerModal({ siteName, initialValues, isEditing, saving, onClose, onSubmit, onDelete }: Props) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);

  const plannedHeadcount = useMemo(() => values.entries.reduce((sum, entry) => sum + count(entry.planned), 0), [values.entries]);
  const actualHeadcount = useMemo(() => values.entries.reduce((sum, entry) => sum + count(entry.actual), 0), [values.entries]);

  const updateEntry = (id: string, field: keyof WorkforceEntry, value: string) => {
    setValues(current => ({
      ...current,
      entries: current.entries.map(entry => {
        if (entry.id !== id) return entry;
        if (field === 'planned' || field === 'actual') {
          const parsed = value === '' ? null : Number(value);
          if (parsed !== null && (!Number.isFinite(parsed) || parsed < 0)) return entry;
          return { ...entry, [field]: parsed };
        }
        return { ...entry, [field]: value };
      }),
    }));
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!values.date) {
      setError('Choisissez une date pour cette journée.');
      return;
    }
    try {
      await onSubmit(values);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Impossible d’enregistrer cette journée.');
    }
  };

  const countInputClass = 'w-full rounded border border-slate-300 px-2 py-2 text-center text-sm tabular-nums outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-100';
  const textInputClass = 'w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-100';
  const labelClass = 'mb-1 block text-xs font-semibold text-slate-600';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-sm" onMouseDown={event => event.target === event.currentTarget && !saving && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="manpower-modal-title" className="max-h-[94vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">{siteName}</p>
            <h2 id="manpower-modal-title" className="mt-1 text-xl font-bold text-slate-900">{isEditing ? 'Modifier la journée' : 'Ajouter une journée d’effectif'}</h2>
            <p className="mt-1 text-sm text-slate-500">La date et les effectifs prévus/réels sont conservés. Métier et prestataire sont facultatifs et libres.</p>
          </div>
          <button type="button" aria-label="Fermer" disabled={saving} onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-40"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={submit} className="space-y-5">
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <div className="grid gap-4 md:grid-cols-[220px_1fr]">
            <label className="text-sm font-semibold text-slate-700">Date
              <input required disabled={saving} type="date" value={values.date} onClick={showDatePicker} onKeyDown={event => { if (event.key !== 'Tab') event.preventDefault(); }} onChange={event => setValues(current => ({ ...current, date: event.target.value }))} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100" />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-[10px] font-semibold text-slate-500">Prévu</p><p className="mt-1 text-lg font-bold text-slate-900">{plannedHeadcount}</p></div>
              <div className="rounded-lg border border-fuchsia-200 bg-fuchsia-50 p-3"><p className="text-[10px] font-semibold text-slate-500">Réel</p><p className="mt-1 text-lg font-bold text-slate-900">{actualHeadcount}</p></div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-[10px] font-semibold text-slate-500">Heures réelles estimées</p><p className="mt-1 text-lg font-bold text-slate-900">{(actualHeadcount * 7.5).toLocaleString('fr-FR')} h</p></div>
            </div>
          </div>

          <section aria-labelledby="workforce-entries-title" className="rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div><h3 id="workforce-entries-title" className="text-sm font-bold text-slate-800">Détail des équipes</h3><p className="mt-1 text-xs text-slate-500">Ajoutez une ligne par métier, prestataire ou équipe à suivre.</p></div>
              <button type="button" disabled={saving} onClick={() => setValues(current => ({ ...current, entries: [...current.entries, createEmptyWorkforceEntry()] }))} className="inline-flex items-center gap-2 rounded-lg border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-50 disabled:opacity-40"><Plus className="h-4 w-4" />Ajouter une ligne</button>
            </div>
            <div className="space-y-3 p-4">
              {values.entries.map((entry, index) => <div key={entry.id} className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_120px_120px_40px] sm:items-end">
                <label><span className={labelClass}>Métier (facultatif)</span><input aria-label={`Métier ligne ${index + 1}`} disabled={saving} type="text" maxLength={100} placeholder="Ex. coffreur" value={entry.profession} onChange={event => updateEntry(entry.id, 'profession', event.target.value)} className={textInputClass} /></label>
                <label><span className={labelClass}>Prestataire (facultatif)</span><input aria-label={`Prestataire ligne ${index + 1}`} disabled={saving} type="text" maxLength={120} placeholder="Ex. entreprise" value={entry.provider} onChange={event => updateEntry(entry.id, 'provider', event.target.value)} className={textInputClass} /></label>
                <label><span className={labelClass}>Prévu</span><input aria-label={`Effectif prévu ligne ${index + 1}`} disabled={saving} type="number" min="0" step="1" value={entry.planned ?? ''} onChange={event => updateEntry(entry.id, 'planned', event.target.value)} className={`${countInputClass} bg-white`} /></label>
                <label><span className={labelClass}>Réel</span><input aria-label={`Effectif réel ligne ${index + 1}`} disabled={saving} type="number" min="0" step="1" value={entry.actual ?? ''} onChange={event => updateEntry(entry.id, 'actual', event.target.value)} className={`${countInputClass} border-fuchsia-200 bg-fuchsia-50`} /></label>
                <button type="button" aria-label={`Supprimer la ligne ${index + 1}`} disabled={saving} onClick={() => setValues(current => ({ ...current, entries: current.entries.filter(item => item.id !== entry.id) }))} className="flex h-10 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>
              </div>)}
              {values.entries.length === 0 && <p className="py-6 text-center text-sm text-slate-500">Aucune équipe saisie. Vous pouvez enregistrer la journée sans détail ou ajouter une ligne.</p>}
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            {isEditing && onDelete ? <button type="button" disabled={saving} onClick={async () => { try { await onDelete(); } catch (deleteError) { setError(deleteError instanceof Error ? deleteError.message : 'Impossible de supprimer cette journée.'); } }} className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"><Trash2 className="h-4 w-4" />Supprimer</button> : <span />}
            <div className="flex gap-3">
              <button type="button" disabled={saving} onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">Annuler</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:cursor-wait disabled:opacity-60">{saving ? 'Enregistrement…' : isEditing ? 'Enregistrer' : 'Ajouter la journée'}</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
