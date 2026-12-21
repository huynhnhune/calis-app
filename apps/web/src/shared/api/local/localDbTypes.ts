export type Row = Record<string, unknown>;

export interface Tx {
  query<T = Row>(sql: string, params?: unknown[]): Promise<{ rows: T[]; fields: Array<{ name: string }> }>;
}

export interface LocalDb {
  admin<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  as<T>(userId: string, fn: (tx: Tx) => Promise<T>): Promise<T>;
}
