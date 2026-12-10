import React from 'react';
import { euro, signedEuro } from './format';

interface BudgetCardProps {
  title: string;
  planned: number;
  actual: number;
  footer: React.ReactNode;
}

// Compare le budget prévisionnel (plans couverts) au réel commandé
const BudgetCard: React.FC<BudgetCardProps> = ({ title, planned, actual, footer }) => {
  const gap = actual - planned;
  const max = Math.max(planned, actual, 1);
  const width = (value: number) => `${Math.max(value > 0 ? 2 : 0, (value / max) * 100)}%`;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-3 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
        {gap !== 0 && (
          <span
            className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
              gap > 0 ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'
            }`}
          >
            {signedEuro(gap)}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-gray-600">Prévisionnel</span>
          <span className="font-semibold text-gray-900">{euro(planned)}</span>
        </div>
        <div className="h-2 rounded-full bg-gray-100" aria-hidden="true">
          <div className="h-2 rounded-full bg-stone-400" style={{ width: width(planned) }} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-gray-600">Réel (commandé)</span>
          <span className="font-bold text-gray-900">{euro(actual)}</span>
        </div>
        <div className="h-2 rounded-full bg-gray-100" aria-hidden="true">
          <div className="h-2 rounded-full bg-gray-900" style={{ width: width(actual) }} />
        </div>
      </div>
      <p className="text-xs text-gray-600">{footer}</p>
    </div>
  );
};

export default BudgetCard;
