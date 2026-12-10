const API_BASE = 'http://localhost:3000';

export interface LotSummary {
  id: string;
  key: string;
  label: string;
  description: string;
  plansCount: number;
  progressPct: number;
}

export interface LotPlanDetail {
  id: string;
  name: string;
  level: string;
  number: string;
  index: string;
  planned: number;
  actual: number | null;
  sentDate: string | null;
  deliveryFrom: string | null;
  deliveryTo: string | null;
  status: 'RECEPTIONNE' | 'RELIQUAT' | 'TRANSMIS';
}

export interface LotDetail extends LotSummary {
  title: string;
  subcontractor: string;
  marketLabel: string;
  marketAmount: number;
  marketQuantity: number;
  unit: string;
  quantityLabel: string;
  deliveredLabel: string;
  unitPrice: number;
  remainingShipmentsNote?: string;
  plans: LotPlanDetail[];
  nextShipments: { id: string; name: string; date: string | null }[];
}

const authHeaders = () => {
  const token = localStorage.getItem('access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const lotsService = {
  async list(siteId: string): Promise<LotSummary[]> {
    const response = await fetch(`${API_BASE}/sites/${encodeURIComponent(siteId)}/lots`, {
      headers: authHeaders(),
    });
    if (!response.ok) throw new Error(`Impossible de charger les lots (${response.status})`);
    return response.json();
  },

  async get(siteId: string, key: string): Promise<LotDetail> {
    const response = await fetch(`${API_BASE}/sites/${encodeURIComponent(siteId)}/lots/${encodeURIComponent(key)}`, {
      headers: authHeaders(),
    });
    if (!response.ok) throw new Error(`Impossible de charger le lot (${response.status})`);
    return response.json();
  },
};
