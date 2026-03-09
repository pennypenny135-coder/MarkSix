export interface DrawRecord {
  id: string;
  date: string; // stored as ISO string
  numbers: [number, number, number, number, number, number];
  special: number;
}

export interface NumberStat {
  number: number;
  count: number;
  probability: number;
}
