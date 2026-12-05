import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { env } from '../env.ts';
import { SCHEMA } from './schema.ts';

fs.mkdirSync(path.dirname(env.dbFile), { recursive: true });

export const db = new DatabaseSync(env.dbFile);

db.exec('PRAGMA journal_mode = WAL');
db.exec('PRAGMA foreign_keys = ON');
db.exec(SCHEMA);

/** node:sqlite returns SQL NULL as null and integers as number|bigint. */
type Row = Record<string, unknown>;

export const all = <T = Row>(sql: string, ...params: unknown[]): T[] =>
  db.prepare(sql).all(...(params as never[])) as T[];

export const get = <T = Row>(sql: string, ...params: unknown[]): T | undefined =>
  db.prepare(sql).get(...(params as never[])) as T | undefined;

export const run = (sql: string, ...params: unknown[]) =>
  db.prepare(sql).run(...(params as never[]));

/** Wrap a set of writes so a mid-way failure rolls everything back. */
export const tx = <T>(fn: () => T): T => {
  db.exec('BEGIN');
  try {
    const out = fn();
    db.exec('COMMIT');
    return out;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
};

/* JSON columns — SQLite has no array type, so lists round-trip as TEXT. */
export const toJson = (v: unknown) => JSON.stringify(v ?? null);

export const fromJson = <T>(v: unknown, fallback: T): T => {
  if (typeof v !== 'string' || v === '') return fallback;
  try {
    const parsed = JSON.parse(v) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

/** SQLite stores booleans as 0/1. */
export const toBool = (v: unknown) => Number(v) === 1;
export const fromBool = (v: boolean) => (v ? 1 : 0);

export const nowIso = () => new Date().toISOString();
