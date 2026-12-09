import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { Field } from '../../Tools/Input/Input';
import { WORKFORCE_TRADES, type ManpowerFormValues, type ManpowerInput, type WorkforceTrade } from '../../../Pages/Worksites/manpower.types';

interface Props {
  siteName: string;
  initialValues: ManpowerFormValues;
  isEditing: boolean;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: ManpowerInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}

export default function ManpowerModal({ siteName, initialValues, isEditing, saving, onClose, onSubmit, onDelete }: Props) {
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose, saving]);

  const setNumber = (key: 'weekNumber' | 'year' | 'plannedHours' | 'realizedHours' | 'employees', value: string) => {
    setValues(current => ({ ...current, [key]: value === '' ? '' : Number(value) }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    const requiredNumbers = [values.weekNumber, values.year, values.plannedHours, values.realizedHours, values.employees];
    if (requiredNumbers.some(value => value === '' || !Number.isFinite(value))) {
      setError('Tous les champs numériques sont obligatoires.');
      return;
    }
    if (!values.trade) {
      setError('Sélectionnez un métier.');
      return;
    }
    const weekNumber = Number(values.weekNumber);
    const year = Number(values.year);
    const plannedHours = Number(values.plannedHours);
    const realizedHours = Number(values.realizedHours);
    const employees = Number(values.employees);
    if (!Number.isInteger(weekNumber) || weekNumber < 1 || weekNumber > 53) {
      setError('Le numéro de semaine doit être compris entre 1 et 53.');
      return;
    }
    if (!Number.isInteger(year) || year < 1 || !Number.isInteger(employees) || employees < 0 || plannedHours < 0 || realizedHours < 0) {
      setError('L’année, l’effectif et les heures doivent être des valeurs valides et positives.');
      return;
    }
    try {
      await onSubmit({ weekNumber, year, trade: values.trade, plannedHours, realizedHours, employees });
    } catch (err) { setError(err instanceof Error ? err.message : 'Impossible d’enregistrer la saisie.'); }
  };

  const selectClass = 'mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50';

  return <>
    <div className="fixed inset-0 z-40 bg-slate-950/35 backdrop-blur-[2px]" onMouseDown={() => !saving && onClose()} aria-hidden="true" />
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="manpower-modal-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl sm:p-7">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">{siteName}</p>
            <h2 id="manpower-modal-title" className="mt-1 text-xl font-semibold text-gray-900">{isEditing ? 'Modifier la saisie MO' : 'Saisie MO'}</h2>
            <p className="mt-1 text-sm text-slate-500">Renseignez les heures prévues et réalisées.</p>
          </div>
          <button type="button" aria-label="Fermer" disabled={saving} onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-5">
          {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
          <label className="text-sm font-medium text-gray-700">Métier
            <select required value={values.trade} disabled={saving} onChange={event => setValues(current => ({ ...current, trade: event.target.value as WorkforceTrade | '' }))} className={selectClass}>
              <option value="" disabled>Choisir un métier</option>
              {WORKFORCE_TRADES.map(trade => <option key={trade.value} value={trade.value}>{trade.label}</option>)}
            </select>
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Semaine" name="weekNumber" type="number" min={1} max={53} step={1} value={String(values.weekNumber)} onChange={event => setNumber('weekNumber', event.target.value)} required disabled={saving} />
            <Field label="Année" name="year" type="number" min={1} step={1} value={String(values.year)} onChange={event => setNumber('year', event.target.value)} required disabled={saving} />
            <Field label="Effectif prévu" name="employees" type="number" min={0} step={1} value={String(values.employees)} onChange={event => setNumber('employees', event.target.value)} required disabled={saving} />
            <Field label="Heures prévues" name="plannedHours" type="number" min={0} step="any" value={String(values.plannedHours)} onChange={event => setNumber('plannedHours', event.target.value)} required disabled={saving} />
            <div className="sm:col-span-2"><Field label="Heures réalisées" name="realizedHours" type="number" min={0} step="any" value={String(values.realizedHours)} onChange={event => setNumber('realizedHours', event.target.value)} required disabled={saving} /></div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            {isEditing && onDelete ? <button type="button" disabled={saving} onClick={async () => { try { await onDelete(); } catch (err) { setError(err instanceof Error ? err.message : 'Impossible de supprimer.'); } }} className="flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50"><Trash2 className="h-4 w-4" />Supprimer</button> : <span />}
            <div className="flex gap-3">
              <button type="button" disabled={saving} onClick={onClose} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50">Annuler</button>
              <button type="submit" disabled={saving} className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-60">{saving ? 'Enregistrement…' : isEditing ? 'Enregistrer' : 'Ajouter'}</button>
            </div>
          </div>
        </form>
      </section>
    </div>
  </>;
}
