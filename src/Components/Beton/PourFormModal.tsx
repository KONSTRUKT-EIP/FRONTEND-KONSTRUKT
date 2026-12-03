import React, { useState } from 'react';
import type { BetonOuvrage, BetonZone } from './metrics';

export interface PourFormValues {
  date: string;
  ouvrageId: string;
  volume: string;
}

interface PourFormModalProps {
  zones: BetonZone[];
  ouvrages: BetonOuvrage[];
  defaultDate: Date;
  defaultOuvrageId?: string;
  onClose: () => void;
  // date au format AAAA-MM-JJ ; les erreurs levées sont affichées dans la modale
  onSubmit: (values: { date: string; ouvrage: BetonOuvrage; volume: number | null }) => Promise<void>;
}

const toInputDate = (date: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export default function PourFormModal({
  zones,
  ouvrages,
  defaultDate,
  defaultOuvrageId,
  onClose,
  onSubmit,
}: PourFormModalProps) {
  const [values, setValues] = useState<PourFormValues>({
    date: toInputDate(defaultDate),
    ouvrageId: defaultOuvrageId ?? ouvrages[0]?.id ?? '',
    volume: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const update = (key: keyof PourFormValues, value: string) => setValues((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const ouvrage = ouvrages.find((o) => o.id === values.ouvrageId);
    if (!ouvrage) {
      setError('Choisissez un ouvrage.');
      return;
    }
    const raw = values.volume.trim().replace(',', '.');
    const volume = raw === '' ? null : Number(raw);
    if (volume !== null && (!Number.isFinite(volume) || volume <= 0)) {
      setError('Le volume doit être un nombre positif.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSubmit({ date: values.date, ouvrage, volume });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Impossible d'enregistrer le coulage.");
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pour-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="pour-modal-title" className="text-xl font-bold text-gray-900">
              Saisir un coulage
            </h2>
            <p className="mt-1 text-sm text-gray-500">Le volume est ajouté au coulé réel de l'ouvrage.</p>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-2 text-xl leading-none text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <label className="block text-sm font-medium text-gray-700">
            Date du coulage
            <input
              required
              type="date"
              value={values.date}
              onChange={(event) => update('date', event.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Ouvrage
            <select
              required
              value={values.ouvrageId}
              onChange={(event) => update('ouvrageId', event.target.value)}
              className={inputClass}
            >
              {zones.map((zone) => (
                <optgroup key={zone.id} label={zone.label}>
                  {ouvrages
                    .filter((o) => o.zoneId === zone.id)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Volume coulé (m³) <span className="font-normal text-gray-400">(laisser vide si non connu)</span>
            <input
              inputMode="decimal"
              value={values.volume}
              onChange={(event) => update('volume', event.target.value)}
              placeholder="Ex. 12,5"
              className={inputClass}
            />
          </label>

          <div className="flex justify-end gap-3 border-t border-gray-100 pt-5">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:cursor-wait disabled:opacity-60"
            >
              {saving ? 'Enregistrement…' : 'Enregistrer le coulage'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
