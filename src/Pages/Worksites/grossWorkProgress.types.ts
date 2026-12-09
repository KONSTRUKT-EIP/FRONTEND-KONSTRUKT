export type ProgressUnit = 'ml' | 'm²' | 'U';

export interface ProgressCategory {
  id: string;
  name: string;
}

export interface ProgressCategoryInput {
  name: string;
}

export interface ProgressWorkItem {
  id: string;
  categoryId: string;
  name: string;
  unit: ProgressUnit;
  plannedTotal: number;
}

export interface ProgressRecord {
  id: string;
  workItemId: string;
  date: string;
  planned: number;
  actual: number | null;
  comment: string;
}

export type ProgressRecordInput = Omit<ProgressRecord, 'id'>;
export type ProgressWorkItemInput = Omit<ProgressWorkItem, 'id'>;
