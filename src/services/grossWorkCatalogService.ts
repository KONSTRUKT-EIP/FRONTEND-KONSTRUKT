import type { ProgressCategory, ProgressCategoryInput, ProgressUnit, ProgressWorkItem, ProgressWorkItemInput } from '../Pages/Worksites/grossWorkProgress.types';

const API_BASE = 'http://localhost:3000';
const TABLE_NAME = 'Gross work catalog';

interface GenericTable {
  id: string;
  name: string;
}

interface GenericTableRow {
  id: string;
  data: Record<string, unknown>;
}

export interface ProgressCatalog {
  categories: ProgressCategory[];
  workItems: ProgressWorkItem[];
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

async function getOrCreateTable(siteId: string): Promise<GenericTable> {
  const tables = await request<GenericTable[]>(`/dashboard/tables?siteId=${encodeURIComponent(siteId)}`);
  const existing = tables.find(table => table.name === TABLE_NAME);
  if (existing) return existing;
  return request<GenericTable>('/dashboard/tables', {
    method: 'POST',
    body: JSON.stringify({
      name: TABLE_NAME,
      siteId,
      columns: { kind: 'string', name: 'string', categoryId: 'string', unit: 'string', plannedTotal: 'number' },
    }),
  });
}

function parseCategory(row: GenericTableRow): ProgressCategory | null {
  if (row.data.kind !== 'category' || typeof row.data.name !== 'string') return null;
  return { id: row.id, name: row.data.name };
}

function parseWorkItem(row: GenericTableRow): ProgressWorkItem | null {
  const { kind, categoryId, name, unit, plannedTotal } = row.data;
  if (
    kind !== 'workItem' || typeof categoryId !== 'string' || typeof name !== 'string' ||
    (unit !== 'ml' && unit !== 'm²' && unit !== 'U') ||
    typeof plannedTotal !== 'number' || !Number.isFinite(plannedTotal)
  ) return null;
  return { id: row.id, categoryId, name, unit: unit as ProgressUnit, plannedTotal };
}

async function createRow(tableId: string, data: Record<string, unknown>): Promise<GenericTableRow> {
  return request<GenericTableRow>(`/dashboard/tables/${tableId}/rows`, {
    method: 'POST',
    body: JSON.stringify({ data }),
  });
}

async function updateRow(rowId: string, data: Record<string, unknown>): Promise<GenericTableRow> {
  return request<GenericTableRow>(`/dashboard/tables/rows/${encodeURIComponent(rowId)}`, {
    method: 'PUT',
    body: JSON.stringify({ data }),
  });
}

export const grossWorkCatalogService = {
  async list(siteId: string): Promise<ProgressCatalog> {
    const table = await getOrCreateTable(siteId);
    const rows = await request<GenericTableRow[]>(`/dashboard/tables/${table.id}/rows`);
    return {
      categories: rows.map(parseCategory).filter((value): value is ProgressCategory => value !== null)
        .sort((left, right) => left.name.localeCompare(right.name, 'fr')),
      workItems: rows.map(parseWorkItem).filter((value): value is ProgressWorkItem => value !== null)
        .sort((left, right) => left.name.localeCompare(right.name, 'fr')),
    };
  },

  async createCategory(siteId: string, category: ProgressCategoryInput): Promise<ProgressCategory> {
    const table = await getOrCreateTable(siteId);
    const row = await createRow(table.id, { kind: 'category', name: category.name.trim() });
    const created = parseCategory(row);
    if (!created) throw new Error('Le backend a renvoyé une catégorie invalide.');
    return created;
  },

  async updateCategory(categoryId: string, category: ProgressCategoryInput): Promise<ProgressCategory> {
    const row = await updateRow(categoryId, { kind: 'category', name: category.name.trim() });
    const updated = parseCategory(row);
    if (!updated) throw new Error('Le backend a renvoyé une catégorie invalide.');
    return updated;
  },

  async deleteCategory(categoryId: string): Promise<void> {
    await request<GenericTableRow>(`/dashboard/tables/rows/${encodeURIComponent(categoryId)}`, { method: 'DELETE' });
  },

  async createWorkItem(siteId: string, workItem: ProgressWorkItemInput): Promise<ProgressWorkItem> {
    const table = await getOrCreateTable(siteId);
    const row = await createRow(table.id, { kind: 'workItem', ...workItem, name: workItem.name.trim() });
    const created = parseWorkItem(row);
    if (!created) throw new Error('Le backend a renvoyé un ouvrage invalide.');
    return created;
  },

  async updateWorkItem(workItemId: string, workItem: ProgressWorkItemInput): Promise<ProgressWorkItem> {
    const row = await updateRow(workItemId, { kind: 'workItem', ...workItem, name: workItem.name.trim() });
    const updated = parseWorkItem(row);
    if (!updated) throw new Error('Le backend a renvoyé un ouvrage invalide.');
    return updated;
  },

  async deleteWorkItem(workItemId: string): Promise<void> {
    await request<GenericTableRow>(`/dashboard/tables/rows/${encodeURIComponent(workItemId)}`, { method: 'DELETE' });
  },
};
