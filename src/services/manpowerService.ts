import {
  createEmptyManpowerDay,
  WORKFORCE_SUBCONTRACTORS,
  WORKFORCE_TRADES,
  type ManpowerDay,
  type ManpowerDayInput,
  type WorkforceEntry,
  type WorkforceCount,
} from '../Pages/Worksites/manpower.types';

const API_BASE = 'http://localhost:3000';
const TABLE_NAME = 'Effectif GO MO';

interface GenericTable {
  id: string;
  name: string;
}

interface GenericTableRow {
  id: string;
  data: Record<string, unknown>;
}

function headers(): HeadersInit {
  const token = localStorage.getItem('access_token');
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, { ...init, headers: { ...headers(), ...init?.headers } });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string | string[] } | null;
    const message = Array.isArray(payload?.message) ? payload.message.join(', ') : payload?.message;
    throw new Error(message || `Erreur API (${response.status})`);
  }
  return response.json() as Promise<T>;
}

async function getOrCreateTable(siteId: string): Promise<GenericTable> {
  const tables = await request<GenericTable[]>(`/dashboard/tables?siteId=${encodeURIComponent(siteId)}`);
  const existing = tables.find(table => table.name === TABLE_NAME);
  if (existing) return existing;
  return request<GenericTable>('/dashboard/tables', {
    method: 'POST',
    body: JSON.stringify({
      name: TABLE_NAME,
      siteId,
      columns: {
        date: 'date',
        entries: 'json',
      },
    }),
  });
}

function readCount(value: unknown): WorkforceCount {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function readLegacyEntries(data: Record<string, unknown>): WorkforceEntry[] {
  const entries: WorkforceEntry[] = [];
  const planned = data.planned && typeof data.planned === 'object' ? data.planned as Record<string, unknown> : {};
  const actual = data.actual && typeof data.actual === 'object' ? data.actual as Record<string, unknown> : {};
  const subcontractors = data.subcontractors && typeof data.subcontractors === 'object'
    ? data.subcontractors as Record<string, unknown>
    : {};

  WORKFORCE_TRADES.forEach(({ key, label }) => {
    const plannedCount = readCount(planned[key]);
    const actualCount = readCount(actual[key]);
    if (plannedCount !== null || actualCount !== null) {
      entries.push({ id: `legacy-trade-${key}`, profession: label, provider: '', planned: plannedCount, actual: actualCount });
    }
  });
  WORKFORCE_SUBCONTRACTORS.forEach(({ key, label }) => {
    const actualCount = readCount(subcontractors[key]);
    if (actualCount !== null) {
      entries.push({ id: `legacy-provider-${key}`, profession: '', provider: label, planned: null, actual: actualCount });
    }
  });

  const pelleur = readCount(data.pelleur);
  if (pelleur !== null) entries.push({ id: 'legacy-pelleur', profession: 'Pelleur', provider: '', planned: null, actual: pelleur });
  const interimGo = readCount(data.interimGo);
  if (interimGo !== null) entries.push({ id: 'legacy-interim-go', profession: 'Intérimaires GO', provider: '', planned: null, actual: interimGo });
  return entries;
}

function parseRecord(row: GenericTableRow): ManpowerDay | null {
  const date = row.data.date;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const rawEntries = row.data.entries;
  const entries = Array.isArray(rawEntries)
    ? rawEntries.flatMap((rawEntry, index) => {
      if (!rawEntry || typeof rawEntry !== 'object') return [];
      const entry = rawEntry as Record<string, unknown>;
      return [{
        id: typeof entry.id === 'string' ? entry.id : `entry-${row.id}-${index}`,
        profession: typeof entry.profession === 'string' ? entry.profession : '',
        provider: typeof entry.provider === 'string' ? entry.provider : '',
        planned: readCount(entry.planned),
        actual: readCount(entry.actual),
      }];
    })
    : readLegacyEntries(row.data);

  return {
    id: row.id,
    date,
    entries: entries.length ? entries : (Array.isArray(rawEntries) ? [] : createEmptyManpowerDay(date).entries),
  };
}

function toData(day: ManpowerDayInput): Record<string, unknown> {
  return {
    date: day.date,
    entries: day.entries
      .filter(entry => entry.profession.trim() || entry.provider.trim() || entry.planned !== null || entry.actual !== null)
      .map(entry => ({
        profession: entry.profession.trim(),
        provider: entry.provider.trim(),
        planned: entry.planned,
        actual: entry.actual,
      })),
  };
}

export const manpowerService = {
  async list(siteId: string): Promise<ManpowerDay[]> {
    const table = await getOrCreateTable(siteId);
    const rows = await request<GenericTableRow[]>(`/dashboard/tables/${table.id}/rows`);
    return rows.map(parseRecord).filter((record): record is ManpowerDay => record !== null)
      .sort((left, right) => left.date.localeCompare(right.date));
  },

  async create(siteId: string, day: ManpowerDayInput): Promise<ManpowerDay> {
    const table = await getOrCreateTable(siteId);
    const row = await request<GenericTableRow>(`/dashboard/tables/${table.id}/rows`, {
      method: 'POST',
      body: JSON.stringify({ data: toData(day) }),
    });
    const created = parseRecord(row);
    if (!created) throw new Error('Le backend a renvoyé une journée MO invalide.');
    return created;
  },

  async update(rowId: string, day: ManpowerDayInput): Promise<ManpowerDay> {
    const row = await request<GenericTableRow>(`/dashboard/tables/rows/${encodeURIComponent(rowId)}`, {
      method: 'PUT',
      body: JSON.stringify({ data: toData(day) }),
    });
    const updated = parseRecord(row);
    if (!updated) throw new Error('Le backend a renvoyé une journée MO invalide.');
    return updated;
  },

  async remove(rowId: string): Promise<void> {
    await request<GenericTableRow>(`/dashboard/tables/rows/${encodeURIComponent(rowId)}`, { method: 'DELETE' });
  },
};
