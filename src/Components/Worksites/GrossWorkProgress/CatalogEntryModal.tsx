import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { ProgressCategory, ProgressCategoryInput, ProgressUnit, ProgressWorkItem, ProgressWorkItemInput } from '../../../Pages/Worksites/grossWorkProgress.types';

type CatalogMode = 'CATEGORY' | 'WORK_ITEM';

interface CatalogEntryModalProps {
  mode: CatalogMode;
  categories: ProgressCategory[];
  category?: ProgressCategory | null;
  workItem?: ProgressWorkItem | null;
  initialCategoryId?: string;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSaveCategory: (value: ProgressCategoryInput) => void;
  onSaveWorkItem: (value: ProgressWorkItemInput) => void;
}

export default function CatalogEntryModal({ mode, categories, category, workItem, initialCategoryId, saving, error, onClose, onSaveCategory, onSaveWorkItem }: CatalogEntryModalProps) {
  const [name, setName] = useState(category?.name ?? workItem?.name ?? '');
  const [categoryId, setCategoryId] = useState(workItem?.categoryId ?? initialCategoryId ?? categories[0]?.id ?? '');
  const [unit, setUnit] = useState<ProgressUnit>(workItem?.unit ?? 'ml');
  const [plannedTotal, setPlannedTotal] = useState(workItem ? String(workItem.plannedTotal) : '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const isEditing = Boolean(category || workItem);
  const inputClass = 'mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-800 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:bg-slate-100';

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) {
      setValidationError(mode === 'CATEGORY' ? 'Le nom de la catégorie est obligatoire.' : 'Le nom de l’ouvrage est obligatoire.');
      return;
    }
    if (mode === 'CATEGORY') {
      onSaveCategory({ name });
      return;
    }
    const total = Number(plannedTotal);
    if (!categoryId || plannedTotal === '' || !Number.isFinite(total) || total < 0) {
      setValidationError('Choisissez une catégorie et renseignez une quantité totale valide.');
      return;
    }
    onSaveWorkItem({ categoryId, name, unit, plannedTotal: total });
  };

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" onMouseDown={event => event.target === event.currentTarget && !saving && onClose()}>
      <section role="dialog" aria-modal="true" aria-labelledby="catalog-entry-title" className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="catalog-entry-title" className="text-xl font-bold text-slate-900">{mode === 'CATEGORY' ? (isEditing ? 'Modifier la catégorie' : 'Ajouter une catégorie') : (isEditing ? 'Modifier l’ouvrage' : 'Ajouter un ouvrage')}</h2>
            <p className="mt-1 text-sm text-slate-500">{mode === 'CATEGORY' ? 'Exemple : Fondation, Infra / Socle, Superstructure.' : 'Exemple : Verticaux SS1, Poutres RDC ou Semelles / Longrines.'}</p>
          </div>
          <button type="button" aria-label="Fermer" disabled={saving} onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-40"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(validationError || error) && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{validationError || error}</p>}
          {mode === 'WORK_ITEM' && <label className="block text-sm font-medium text-slate-700">Catégorie
            <select required disabled={saving} value={categoryId} onChange={event => setCategoryId(event.target.value)} className={inputClass}>
              <option value="" disabled>Choisir une catégorie</option>
              {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>}
          <label className="block text-sm font-medium text-slate-700">{mode === 'CATEGORY' ? 'Nom de la catégorie' : 'Nom de l’ouvrage'}
            <input required disabled={saving} value={name} onChange={event => setName(event.target.value)} placeholder={mode === 'CATEGORY' ? 'Ex. Fondation' : 'Ex. Verticaux SS1'} className={inputClass} />
          </label>
          {mode === 'WORK_ITEM' && <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Unité
              <select disabled={saving} value={unit} onChange={event => setUnit(event.target.value as ProgressUnit)} className={inputClass}>
                <option value="ml">Mètre linéaire (ml)</option>
                <option value="m²">Mètre carré (m²)</option>
                <option value="U">Unité (U)</option>
              </select>
            </label>
            <label className="text-sm font-medium text-slate-700">Quantité totale prévue
              <input required disabled={saving} type="number" min="0" step="0.01" value={plannedTotal} onChange={event => setPlannedTotal(event.target.value)} placeholder="Ex. 206" className={inputClass} />
            </label>
          </div>}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button type="button" disabled={saving} onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">Annuler</button>
            <button type="submit" disabled={saving || (mode === 'WORK_ITEM' && categories.length === 0)} className="rounded-lg bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:cursor-wait disabled:opacity-60">{saving ? 'Enregistrement…' : isEditing ? 'Enregistrer' : 'Ajouter'}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
