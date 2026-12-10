import React from 'react';
import type { MeshOrder, MeshPanelType } from '../../services/meshService';
import PanelChip from './PanelChip';
import { euro, tonnes } from './format';

interface OrdersCardProps {
  orders: MeshOrder[];
  toOrder: MeshPanelType[];
  laborUnitPrice: number;
}

const OrdersCard: React.FC<OrdersCardProps> = ({ orders, toOrder, laborUnitPrice }) => (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col gap-3 min-w-0">
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold text-gray-800">Commandes</h3>
      <span className="rounded bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600">
        {orders.length} commandée{orders.length > 1 ? 's' : ''}
      </span>
    </div>

    {orders.length === 0 && <p className="text-xs text-gray-500">Aucune commande pour l'instant.</p>}

    <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
      {[...orders].reverse().map((order) => (
        <li key={order.id} className="rounded-lg border border-gray-200 p-3 flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm font-bold text-gray-900">{order.reference}</span>
            <span className="text-xs text-gray-600">{tonnes(order.weight)}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {order.items.map((item) => (
              <PanelChip key={item.panelTypeId} quantity={item.quantity} code={item.code} />
            ))}
          </div>
          <div className="flex justify-between gap-2 text-xs text-gray-600">
            <span>Achat {euro(order.purchaseAmount)}</span>
            <span>Pose {euro(order.weight * laborUnitPrice)}</span>
          </div>
        </li>
      ))}
    </ul>

    {toOrder.length > 0 && (
      <div className="rounded-lg border border-red-200 bg-red-50/40 p-3 flex flex-col gap-2">
        <span className="text-xs font-semibold text-red-700">À prévoir</span>
        <div className="flex flex-wrap gap-1">
          {toOrder.map((type) => (
            <PanelChip
              key={type.id}
              quantity={type.toOrder}
              code={type.code}
              className="bg-red-50 border-red-200 text-red-700"
            />
          ))}
        </div>
      </div>
    )}
  </div>
);

export default OrdersCard;
