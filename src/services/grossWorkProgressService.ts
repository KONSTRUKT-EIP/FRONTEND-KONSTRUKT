import type { ProgressRecord, ProgressRecordInput } from '../Pages/Worksites/grossWorkProgress.types';

const API_BASE = 'http://localhost:3000';
const TABLE_NAME = 'Gross work progress';

interface GenericTable {
  id: string;
  name: string;
}

interface GenericTableRow {
  id: string;
  data: Record<string, unknown>;
}

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...getHeaders(), ...init?.headers },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { message?: string | string[] } | null;
    const message = Array.isArray(payload?.message) ? payload.message.join(', ') : payload?.message;
    throw new Error(message || `Erreur API (${response.status})`);
  }
  return response.json() as Promise<T>;
}

function parseRecord(row: GenericTableRow): ProgressRecord | null {
  const { workItemId, date, planned, actual, comment } = row.data;
  if (
    typeof workItemId !== 'string' ||
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    typeof planned !== 'number' ||
    (actual !== null && actual !== undefined && typeof actual !== 'number')
  ) return null;

  return {
    id: row.id,
    workItemId,
    date,
    planned,
    actual: typeof actual === 'number' ? actual : null,
    comment: typeof comment === 'string' ? comment : '',
  };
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
        workItemId: 'string',
        date: 'date',
        planned: 'number',
        actual: 'number',
        comment: 'string',
      },
    }),
  });
}

function toData(record: ProgressRecordInput): Record<string, unknown> {
  return {
    workItemId: record.workItemId,
    date: record.date,
    planned: record.planned,
    actual: record.actual,
    comment: record.comment.trim(),
  };
}

export const grossWorkProgressService = {
  async list(siteId: string): Promise<ProgressRecord[]> {
    const table = await getOrCreateTable(siteId);
    const rows = await request<GenericTableRow[]>(`/dashboard/tables/${table.id}/rows`);
    return rows.map(parseRecord).filter((record): record is ProgressRecord => record !== null)
      .sort((left, right) => left.date.localeCompare(right.date));
  },

  async create(siteId: string, record: ProgressRecordInput): Promise<ProgressRecord> {
    const table = await getOrCreateTable(siteId);
    const row = await request<GenericTableRow>(`/dashboard/tables/${table.id}/rows`, {
      method: 'POST',
      body: JSON.stringify({ data: toData(record) }),
    });
    const created = parseRecord(row);
    if (!created) throw new Error('Le backend a renvoyé un suivi d’avancement invalide.');
    return created;
  },

  async update(recordId: string, record: ProgressRecordInput): Promise<ProgressRecord> {
    const row = await request<GenericTableRow>(`/dashboard/tables/rows/${encodeURIComponent(recordId)}`, {
      method: 'PUT',
      body: JSON.stringify({ data: toData(record) }),
    });
    const updated = parseRecord(row);
    if (!updated) throw new Error('Le backend a renvoyé un suivi d’avancement invalide.');
    return updated;
  },

  async delete(recordId: string): Promise<void> {
    await request<GenericTableRow>(`/dashboard/tables/rows/${encodeURIComponent(recordId)}`, {
      method: 'DELETE',
    });
  },
};
