import React, { useState } from 'react';
import type { CreateMeshOrderPayload, MeshPanelType } from '../../services/meshService';
import { euro } from './format';

interface OrderFormModalProps {
  panelTypes: MeshPanelType[];
  // Quantités pré-remplies (ex. panneaux restant à commander)
  initialQuantities?: Record<string, number>;
  purchaseUnitPrice: number;
  onClose: () => void;
  onSubmit: (payload: CreateMeshOrderPayload) => Promise<void>;
}

const today = () => {
  const date = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const parseDecimal = (value: string) => Number(value.trim().replace(',', '.'));

export default function OrderFormModal({
  panelTypes,
  initialQuantities = {},
  purchaseUnitPrice,
  onClose,
  onSubmit,
}: OrderFormModalProps) {
  const [reference, setReference] = useState('');
  const [orderedAt, setOrderedAt] = useState(today);
  const [weight, setWeight] = useState('');
  const [amount, setAmount] = useState('');
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(panelTypes.map((t) => [t.id, initialQuantities[t.id] ? String(initialQuantities[t.id]) : ''])),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const weightValue = parseDecimal(weight);
  const suggestedAmount = Number.isFinite(weightValue) && weightValue > 0 ? weightValue * purchaseUnitPrice : null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const items = panelTypes
      .map((t) => ({ panelTypeId: t.id, quantity: Number(quantities[t.id] || 0) }))
      .filter((i) => i.quantity !== 0);
    if (items.some((i) => !Number.isInteger(i.quantity) || i.quantity < 0)) {
      setError('Les quantités doivent être des nombres entiers positifs.');
      return;
    }
    if (items.length === 0) {
      setError('Indiquez au moins une quantité de panneaux.');
      return;
    }
    if (!Number.isFinite(weightValue) || weightValue <= 0) {
      setError('Le poids commandé doit être un nombre positif.');
      return;
    }
    const purchaseAmount = amount.trim() === '' ? suggestedAmount ?? 0 : parseDecimal(amount);
    if (!Number.isFinite(purchaseAmount) || purchaseAmount < 0) {
      setError("Le montant d'achat doit être un nombre positif.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        reference: reference.trim(),
        orderedAt,
        weight: Math.round(weightValue * 1000) / 1000,
        purchaseAmount: Math.round(purchaseAmount * 100) / 100,
        items,
      });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Impossible d'enregistrer la commande.");
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60';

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
        aria-labelledby="mesh-order-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="mesh-order-title" className="text-xl font-bold text-gray-900">
              Nouvelle commande
            </h2>
            <p className="mt-1 text-sm text-gray-500">Panneaux de treillis soudés commandés au fournisseur.</p>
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
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">
              Référence
              <input
                required
                disabled={saving}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="Ex. HG4783198"
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Date de commande
              <input
                required
                type="date"
                disabled={saving}
                value={orderedAt}
                onChange={(e) => setOrderedAt(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Poids commandé (T)
              <input
                required
                inputMode="decimal"
                disabled={saving}
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="Ex. 6,52"
                className={inputClass}
              />
            </label>
            <label className="text-sm font-medium text-gray-700">
              Montant d'achat (€)
              <input
                inputMode="decimal"
                disabled={saving}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={suggestedAmount !== null ? euro(suggestedAmount) : 'Ex. 4860,70'}
                className={inputClass}
              />
            </label>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-gray-700">Panneaux commandés</legend>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {panelTypes.map((type) => (
                <label key={type.id} className="text-xs font-medium text-gray-600">
                  {type.code}
                  <input
                    inputMode="numeric"
                    disabled={saving}
                    value={quantities[type.id] ?? ''}
                    onChange={(e) => setQuantities((current) => ({ ...current, [type.id]: e.target.value }))}
                    placeholder="0"
                    className={inputClass}
                  />
                </label>
              ))}
            </div>
          </fieldset>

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
              {saving ? 'Enregistrement…' : 'Enregistrer la commande'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
