import { DrawRecord } from './types';

const STORAGE_KEY = 'marksix_records';

export function getRecords(): DrawRecord[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data) as DrawRecord[];
  } catch {
    return [];
  }
}

export function saveRecords(records: DrawRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function addRecord(record: DrawRecord): DrawRecord[] {
  const records = getRecords();
  records.unshift(record);
  // Sort by date descending
  records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  saveRecords(records);
  return records;
}

export function deleteRecord(id: string): DrawRecord[] {
  const records = getRecords().filter(r => r.id !== id);
  saveRecords(records);
  return records;
}

export function clearRecords(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}
