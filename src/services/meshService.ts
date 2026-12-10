// Lot armature TS (treillis soudés) : données servies par /sites/:id/mesh
const API_BASE = 'http://localhost:3000';

const getAuthHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem('access_token')}`,
});

export type Coverage = 'ORDERED' | 'PARTIAL' | 'NOT_ORDERED';

export interface MeshLot {
  supplier: string;
  purchaseUnitPrice: number;
  subcontractor: string;
  laborUnitPrice: number;
  marketWeight: number;
}

export interface MeshPanelType {
  id: string;
  code: string;
  need: number;
  consumed: number;
  ordered: number;
  theoreticalStock: number;
  toOrder: number;
  realStock: number | null;
}

export interface MeshPlanItem {
  id: string;
  panelTypeId: string;
  code: string;
  quantity: number;
  posed: number;
  coverage: Coverage;
}

export interface MeshPlan {
  id: string;
  name: string;
  reference: string;
  // null : poids à saisir
  weight: number | null;
  panels: number;
  posed: number;
  ordered: boolean;
  toComplete: boolean;
  items: MeshPlanItem[];
}

export interface MeshOrder {
  id: string;
  reference: string;
  orderedAt: string;
  weight: number;
  purchaseAmount: number;
  items: { panelTypeId: string; code: string; quantity: number }[];
}

export interface MeshDashboard {
  lot: MeshLot | null;
  panelTypes: MeshPanelType[];
  plans: MeshPlan[];
  orders: MeshOrder[];
}

export interface CreateMeshOrderPayload {
  reference: string;
  orderedAt: string; // AAAA-MM-JJ
  weight: number;
  purchaseAmount: number;
  items: { panelTypeId: string; quantity: number }[];
}

const handle = async <T>(res: Response): Promise<T> => {
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    const message = Array.isArray(error.message) ? error.message.join(', ') : error.message;
    throw new Error(message || `Erreur ${res.status}`);
  }
  return res.json() as Promise<T>;
};

const siteUrl = (siteId: string) => `${API_BASE}/sites/${encodeURIComponent(siteId)}/mesh`;

export const meshService = {
  async getDashboard(siteId: string): Promise<MeshDashboard> {
    return handle<MeshDashboard>(await fetch(siteUrl(siteId), { headers: getAuthHeader() }));
  },

  async createOrder(siteId: string, payload: CreateMeshOrderPayload): Promise<MeshOrder> {
    const res = await fetch(`${siteUrl(siteId)}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(payload),
    });
    return handle<MeshOrder>(res);
  },

  async updatePanelStock(siteId: string, panelTypeId: string, realStock: number | null) {
    const res = await fetch(`${siteUrl(siteId)}/panel-types/${encodeURIComponent(panelTypeId)}/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ realStock }),
    });
    return handle<{ id: string; realStock: number | null }>(res);
  },
};
