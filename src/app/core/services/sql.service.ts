import { Injectable, isDevMode, signal } from '@angular/core';
import initSqlJs, { Database, SqlJsStatic } from 'sql.js';


const DB_NAME = 'MoneyAppDB';
const STORE_NAME = 'sqlite_store';
const FILE_KEY = 'sqlite_binary';

@Injectable({ providedIn: 'root' })
export class SqlService {
  private db: Database | null = null;

  isReady = signal<boolean>(false);

  get database(): Database | null {
    return this.db;
  }

  async initDatabase(): Promise<void> {
    if (this.isReady()) return;

    try {
      const SQL: SqlJsStatic = await initSqlJs({
        locateFile: (file: string) =>
          !isDevMode() ? `dist/money/browser/db/${file}` : `db/${file}`,
      });

      this.db = new SQL.Database();

      this.db.run(`
        CREATE TABLE IF NOT EXISTS transactions (
          id TEXT PRIMARY KEY,
          date TEXT NOT NULL,
          reference TEXT NOT NULL,
          concept TEXT NOT NULL,
          description TEXT,
          debit REAL NOT NULL DEFAULT 0.0,
          credit REAL NOT NULL DEFAULT 0.0,
          balance REAL NOT NULL DEFAULT 0.0
        );
      `);

      this.isReady.set(true);
    } catch (error) {
      console.error('Error al inicializar sql.js WASM:', error);
    }
  }

  run(sql: string, params: any[] = []): void {
    if (!this.db) throw new Error('Base de datos no inicializada');
    this.db.run(sql, params);
  }

  select<T = any>(sql: string, params: any[] = []): T[] {
    if (!this.db) throw new Error('Base de datos no inicializada');

    const stmt = this.db.prepare(sql);
    stmt.bind(params);

    const results: T[] = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject() as T);
    }
    stmt.free();
    return results;
  }

  exportDatabase(): Uint8Array {
    if (!this.db) throw new Error('Base de datos no inicializada');
    return this.db.export();
  }
}
