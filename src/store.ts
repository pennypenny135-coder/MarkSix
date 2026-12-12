import { DrawRecord } from './types';
import { BUILTIN_RECORDS, DATA_VERSION } from './data/built-in-records';

const STORAGE_KEY = 'marksix_records';
const BUILTIN_VERSION_KEY = 'marksix_builtin_version';
const BUILTIN_ID_PREFIX = 'builtin-';

export function getRecords(): DrawRecord[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    const appliedVersion = localStorage.getItem(BUILTIN_VERSION_KEY);
    let records: DrawRecord[] = data ? JSON.parse(data) as DrawRecord[] : [];

    // 首次访问，或内置数据版本有更新时，同步内置开奖记录。
    // 用户自行新增 / 汇入的记录（非 builtin- 前缀）会保留。
    if (appliedVersion !== DATA_VERSION) {
      const userRecords = records.filter(r => !r.id.startsWith(BUILTIN_ID_PREFIX));
      records = [...userRecords, ...BUILTIN_RECORDS];
      records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      localStorage.setItem(BUILTIN_VERSION_KEY, DATA_VERSION);
    }
    return records;
  } catch {
    // localStorage 不可用时仍返回内置数据，确保网站本身带数据
    return [...BUILTIN_RECORDS];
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
  // 避免清空后刷新又被同步回来；下次数据版本更新时会自动灌入新数据
  localStorage.setItem(BUILTIN_VERSION_KEY, DATA_VERSION);
}

export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}
