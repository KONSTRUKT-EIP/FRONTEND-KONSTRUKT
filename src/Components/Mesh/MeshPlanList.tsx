import React from 'react';
import type { MeshLot, MeshPlan } from '../../services/meshService';
import PanelChip from './PanelChip';
import { coverageChip, euro, tonnes } from './format';

interface MeshPlanListProps {
  plans: MeshPlan[];
  lot: MeshLot;
}

const MeshPlanList: React.FC<MeshPlanListProps> = ({ plans, lot }) => {
  const knownWeight = plans.reduce((sum, p) => sum + (p.weight ?? 0), 0);

  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4 min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-gray-900">Plans et pose sur chantier</h2>
          <p className="text-xs text-gray-500">
            {plans.length} plan{plans.length > 1 ? 's' : ''} · {tonnes(knownWeight)} connus · achat{' '}
            {euro(knownWeight * lot.purchaseUnitPrice)} · pose {euro(knownWeight * lot.laborUnitPrice)}
          </p>
        </div>
        <ul className="flex flex-wrap gap-4 text-[11px] text-gray-500">
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-gray-200 bg-gray-100" aria-hidden="true" /> Commandé
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-gray-300 bg-white" aria-hidden="true" /> Non commandé
          </li>
          <li className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm border border-yellow-300 bg-yellow-100" aria-hidden="true" /> À compléter
          </li>
        </ul>
      </div>

      {plans.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">Aucun plan TS pour ce chantier.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {plans.map((plan) => {
            const posedPct = plan.panels > 0 ? Math.round((plan.posed / plan.panels) * 100) : 0;
            const weight = plan.weight ?? 0;
            return (
              <li
                key={plan.id}
                className={`grid items-center gap-x-4 gap-y-2 rounded-lg border border-gray-200 border-l-4 px-4 py-3 text-sm
                  grid-cols-2 md:grid-cols-[minmax(0,1.6fr)_5rem_minmax(0,2fr)_6rem_6rem_minmax(0,1.6fr)] ${
                    plan.toComplete ? 'border-l-yellow-400' : 'border-l-gray-300'
                  }`}
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 truncate" title={plan.name}>{plan.name}</p>
                  <p className="text-xs text-gray-500">{plan.reference}</p>
                </div>
                <div className="text-right md:text-left">
                  {plan.weight === null ? (
                    <span className="font-semibold text-amber-600">À saisir</span>
                  ) : (
                    <span className="font-semibold text-gray-900">{tonnes(plan.weight)}</span>
                  )}
                </div>
                <div className="col-span-2 md:col-span-1 flex flex-wrap gap-1">
                  {plan.items.map((item) => (
                    <PanelChip
                      key={item.id}
                      quantity={item.quantity}
                      code={item.code}
                      className={coverageChip[item.coverage].className}
                      title={coverageChip[item.coverage].label}
                    />
                  ))}
                </div>
                <div>
                  <p className="text-[11px] text-gray-500">Achat</p>
                  <p className="font-semibold text-gray-900">{euro(weight * lot.purchaseUnitPrice)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-500">Pose</p>
                  <p className="font-semibold text-gray-900">{euro(weight * lot.laborUnitPrice)}</p>
                </div>
                <div className="col-span-2 md:col-span-1 flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-gray-600">
                    <span>
                      Posé {plan.posed} / {plan.panels}
                    </span>
                    <span>{posedPct} %</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-gray-100" aria-hidden="true">
                    <div className="h-1.5 rounded-full bg-blue-600" style={{ width: `${posedPct}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default MeshPlanList;
