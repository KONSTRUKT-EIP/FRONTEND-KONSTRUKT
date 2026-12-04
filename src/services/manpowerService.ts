import type { ManpowerFormValues, ManpowerRecord, WorkforceTrade } from '../Pages/Worksites/manpower.types';

const API_BASE = 'http://localhost:3000';
const TABLE_NAME = 'Main-d’œuvre';

interface GenericTable { id: string; name: string }
interface GenericTableRow { id: string; data: Record<string, unknown> }

function headers(): HeadersInit {
  const token = localStorage.getItem('access_token');
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, { ...init, headers: { ...headers(), ...init?.headers } });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(payload?.message || `Erreur API (${response.status})`);
  }
  return response.json() as Promise<T>;
}

async function getOrCreateTable(siteId: string): Promise<GenericTable> {
  const tables = await request<GenericTable[]>(`/dashboard/tables?siteId=${encodeURIComponent(siteId)}`);
  const existing = tables.find(table => table.name === TABLE_NAME || table.name === 'Main d’œuvre');
  if (existing) return existing;
  return request<GenericTable>('/dashboard/tables', {
    method: 'POST',
    body: JSON.stringify({
      name: TABLE_NAME,
      siteId,
      columns: { weekNumber: 'number', year: 'number', trade: 'string', plannedHours: 'number', realizedHours: 'number', employees: 'number' },
    }),
  });
}

function parseNumber(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

function parseRecord(row: GenericTableRow): ManpowerRecord | null {
  const data = row.data;
  const trade = typeof data.trade === 'string' ? data.trade as WorkforceTrade : null;
  if (!trade) return null;
  return {
    id: row.id,
    weekNumber: parseNumber(data.weekNumber),
    year: parseNumber(data.year),
    trade,
    plannedHours: parseNumber(data.plannedHours),
    realizedHours: parseNumber(data.realizedHours),
    employees: parseNumber(data.employees),
  };
}

function toDto(values: ManpowerFormValues) {
  return {
    weekNumber: values.weekNumber,
    year: values.year,
    trade: values.trade,
    plannedHours: values.plannedHours,
    realizedHours: values.realizedHours,
    employees: values.employees,
  };
}

export const manpowerService = {
  async list(siteId: string): Promise<ManpowerRecord[]> {
    const table = await getOrCreateTable(siteId);
    const rows = await request<GenericTableRow[]>(`/dashboard/tables/${table.id}/rows`);
    return rows.map(parseRecord).filter((row): row is ManpowerRecord => row !== null);
  },
  async create(siteId: string, values: ManpowerFormValues): Promise<ManpowerRecord> {
    const table = await getOrCreateTable(siteId);
    const row = await request<GenericTableRow>(`/dashboard/tables/${table.id}/rows`, { method: 'POST', body: JSON.stringify({ data: toDto(values) }) });
    const record = parseRecord(row);
    if (!record) throw new Error('Le backend a renvoyé une saisie MO invalide.');
    return record;
  },
  async update(recordId: string, values: ManpowerFormValues): Promise<ManpowerRecord> {
    const row = await request<GenericTableRow>(`/dashboard/tables/rows/${recordId}`, { method: 'PUT', body: JSON.stringify({ data: toDto(values) }) });
    const record = parseRecord(row);
    if (!record) throw new Error('Le backend a renvoyé une saisie MO invalide.');
    return record;
  },
  async remove(recordId: string): Promise<void> {
    const response = await fetch(`${API_BASE}/dashboard/tables/rows/${recordId}`, { method: 'DELETE', headers: headers() });
    if (!response.ok) throw new Error('Impossible de supprimer cette saisie MO.');
  },
};
