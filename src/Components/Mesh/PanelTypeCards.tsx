import React, { useState } from 'react';
import type { MeshPanelType } from '../../services/meshService';
import { TO_ORDER_HATCH } from './format';

interface PanelTypeCardsProps {
  panelTypes: MeshPanelType[];
  onSaveStock: (panelTypeId: string, realStock: number | null) => Promise<void>;
}

const StockInput: React.FC<{ type: MeshPanelType; onSave: PanelTypeCardsProps['onSaveStock'] }> = ({ type, onSave }) => {
  const [value, setValue] = useState(type.realStock === null ? '' : String(type.realStock));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const raw = value.trim();
    const next = raw === '' ? null : Number(raw);
    if (next !== null && (!Number.isInteger(next) || next < 0)) {
      setError('Nombre entier positif attendu');
      return;
    }
    if (next === type.realStock) return;
    setSaving(true);
    setError(null);
    try {
      await onSave(type.id, next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible');
    } finally {
      setSaving(false);
    }
  };

  const gap = type.realStock === null ? null : type.realStock - type.theoreticalStock;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={`stock-${type.id}`} className="text-xs font-medium text-gray-700">
          Stock réel chantier
        </label>
        <input
          id={`stock-${type.id}`}
          inputMode="numeric"
          value={value}
          disabled={saving}
          placeholder="À saisir"
          onChange={(event) => setValue(event.target.value)}
          onBlur={save}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          className="w-24 rounded-md border border-gray-300 px-2 py-1.5 text-right text-xs outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
        />
      </div>
      {error ? (
        <p role="alert" className="text-[11px] text-red-600">{error}</p>
      ) : gap === null ? (
        <p className="text-[11px] text-gray-500">À compter sur chantier</p>
      ) : (
        <p className={`text-[11px] ${gap === 0 ? 'text-gray-500' : 'text-red-600'}`}>
          {gap === 0
            ? 'Conforme au stock théorique'
            : `${gap > 0 ? '+' : '−'}${Math.abs(gap)} panneau${Math.abs(gap) > 1 ? 'x' : ''} vs théorique`}
        </p>
      )}
    </div>
  );
};

const PanelTypeCards: React.FC<PanelTypeCardsProps> = ({ panelTypes, onSaveStock }) => {
  const shown = panelTypes.filter((t) => t.need > 0 || t.ordered > 0);
  const withoutNeed = panelTypes.filter((t) => t.need === 0).map((t) => t.code);

  return (
    <section aria-labelledby="panel-types-title">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="panel-types-title" className="text-sm font-semibold text-gray-800">
          Panneaux par type
        </h2>
        <p className="text-xs text-gray-500">
          Besoin des plans = consommé + stock théorique + à commander
          {withoutNeed.length > 0 && ` · ${withoutNeed.join(', ')} : aucun besoin`}
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {shown.map((type) => {
          const total = Math.max(1, type.consumed + type.theoreticalStock + type.toOrder);
          const width = (value: number) => `${(value / total) * 100}%`;
          return (
            <div key={type.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-base font-bold text-gray-900">{type.code}</span>
                <span className="text-xs text-gray-500">
                  besoin <span className="font-bold text-gray-900">{type.need}</span> panneaux
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-sm bg-gray-100" aria-hidden="true">
                <div className="h-full bg-gray-800" style={{ width: width(type.consumed) }} />
                <div className="h-full bg-blue-600" style={{ width: width(type.theoreticalStock) }} />
                <div className="h-full" style={{ width: width(type.toOrder), background: TO_ORDER_HATCH }} />
              </div>
              <dl className="grid grid-cols-3 gap-2 text-[11px] text-gray-600">
                <div>
                  <dt className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm bg-gray-800" aria-hidden="true" /> Consommé
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold text-gray-900">{type.consumed}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm bg-blue-600" aria-hidden="true" /> Stock théorique
                  </dt>
                  <dd className="mt-0.5 text-sm font-bold text-gray-900">{type.theoreticalStock}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-sm" style={{ background: TO_ORDER_HATCH }} aria-hidden="true" /> À commander
                  </dt>
                  <dd className={`mt-0.5 text-sm font-bold ${type.toOrder > 0 ? 'text-red-600' : 'text-gray-900'}`}>
                    {type.toOrder}
                  </dd>
                </div>
              </dl>
              <div className="border-t border-gray-100 pt-3">
                <StockInput key={type.realStock ?? 'empty'} type={type} onSave={onSaveStock} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default PanelTypeCards;
