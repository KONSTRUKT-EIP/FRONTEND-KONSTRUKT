import type { BetonDashboard, BetonPour } from '../Components/Beton/metrics';

const API_BASE = 'http://localhost:3000';

const getAuthHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem('access_token')}`,
});

interface ApiPour {
  id: string;
  date: string;
  label: string;
  structureId: string | null;
  volume: number | null;
}

interface ApiDashboard {
  situationDate: string;
  periodStart: string;
  zones: { id: string; label: string }[];
  structures: {
    id: string;
    zoneId: string;
    name: string;
    market: number;
    plannedToDate: number;
    poured: number;
  }[];
  pours: ApiPour[];
}

export interface CreatePourPayload {
  date: string; // AAAA-MM-JJ
  structureId?: string;
  label?: string;
  volume?: number;
}

// Les dates du back sont au format AAAA-MM-JJ : on les lit en heure locale
const parseDay = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
};

const toPour = (pour: ApiPour): BetonPour => ({ ...pour, date: parseDay(pour.date) });

const handle = async <T>(res: Response): Promise<T> => {
  if (!res.ok) {
    const error = await res.json().catch(() => ({}));
    const message = Array.isArray(error.message) ? error.message.join(', ') : error.message;
    throw new Error(message || `Erreur ${res.status}`);
  }
  return res.json() as Promise<T>;
};

export const concreteService = {
  async getDashboard(siteId: string): Promise<BetonDashboard> {
    const res = await fetch(`${API_BASE}/sites/${encodeURIComponent(siteId)}/concrete`, {
      headers: getAuthHeader(),
    });
    const data = await handle<ApiDashboard>(res);
    return {
      situationDate: parseDay(data.situationDate),
      periodStart: parseDay(data.periodStart),
      zones: data.zones,
      ouvrages: data.structures,
      pours: data.pours.map(toPour),
    };
  },

  async createPour(siteId: string, payload: CreatePourPayload): Promise<BetonPour> {
    const res = await fetch(`${API_BASE}/sites/${encodeURIComponent(siteId)}/concrete/pours`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(payload),
    });
    return toPour(await handle<ApiPour>(res));
  },
};
