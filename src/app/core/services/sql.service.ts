import { Injectable, signal } from '@angular/core';
import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import { DEFAULT_CATEGORIES } from '../../shared/constants/default-categories';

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
        locateFile: (file: string) => `db/${file}`,
      });

      const savedBuffer = await this.getBufferFromIndexedDB();

      if (savedBuffer) {
        try {
          this.db = new SQL.Database(savedBuffer);
        } catch (dbError) {
          this.db = new SQL.Database();
        }
      } else {
        this.db = new SQL.Database();
      }

      this.createTables();

      await this.saveToDisk();

      this.isReady.set(true);
    } catch (error) {
      console.error('Error al inicializar SQLite:', error);
      throw error;
    }
  }

  private saveQueue: Promise<void> = Promise.resolve();

  async saveToDisk(): Promise<void> {
    if (!this.db) return;

    try {
      await this.setBufferInIndexedDB(this.db.export());
    } catch (error) {
      console.error('Error persistendo el binario en IndexedDB:', error);
    }
  }

  persist(): Promise<void> {
    this.saveQueue = this.saveQueue.then(() => this.saveToDisk());
    return this.saveQueue;
  }

  run(sql: string, params: any[] = []): void {
    if (!this.db) throw new Error('Base de datos no inicializada');

    this.db.run(sql, params);

    void this.persist();
  }

  query<T = any>(sql: string, params: any[] = []): T[] {
    if (!this.db) {
      throw new Error('Base de datos no inicializada');
    }

    const cleanSql = sql.trim().toUpperCase();
    const isSelect =
      cleanSql.startsWith('SELECT') ||
      cleanSql.startsWith('PRAGMA') ||
      cleanSql.startsWith('EXPLAIN') ||
      cleanSql.startsWith('WITH');

    if (isSelect) {
      const stmt = this.db.prepare(sql);
      stmt.bind(params);

      const results: T[] = [];
      while (stmt.step()) {
        results.push(stmt.getAsObject() as T);
      }
      stmt.free();
      return results;
    } else {
      // Para escrituras (INSERT, UPDATE, DELETE, ALTER, etc.)
      this.db.run(sql, params);

      // Persistir el cambio binario en IndexedDB de inmediato
      void this.persist();

      return [];
    }
  }

  // Raw binary of the DB in memory, for the backup download in the config UI.
  getBinary(): Uint8Array {
    if (!this.db) throw new Error('Base de datos no inicializada');
    return this.db.export();
  }

  // Raw binary persisted in IndexedDB, without going through the in-memory DB:
  // it is the exact size the database occupies in the storage.
  async getStoredBinary(): Promise<Uint8Array | null> {
    return await this.getBufferFromIndexedDB();
  }

  // Rebuilds the in-memory DB from a backup binary (database recovery).
  async load(buffer: Uint8Array): Promise<void> {
    const SQL: SqlJsStatic = await initSqlJs({
      locateFile: (file: string) => `db/${file}`,
    });

    this.db = new SQL.Database(buffer);
    this.createTables();
    await this.saveToDisk();
    this.isReady.set(true);
  }

  // Drops every table and recreates them empty. Used by "Eliminar cuenta".
  async resetDatabase(): Promise<void> {
    if (!this.db) throw new Error('Base de datos no inicializada');

    this.db.run('DROP TABLE IF EXISTS transactions;');
    this.db.run('DROP TABLE IF EXISTS credit_card;');
    this.db.run('DROP TABLE IF EXISTS payments;');
    this.db.run('DROP TABLE IF EXISTS rules;');
    this.db.run('DROP TABLE IF EXISTS categories;');
    this.createTables();

    // Goes through the queue so a pending persist() does not overwrite the reset.
    await this.persist();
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

  private createTables(): void {
    if (!this.db) return;

    this.db.run(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        icon TEXT
      );
    `);

    this.db.run(`
      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        date TEXT NOT NULL,
        reference TEXT NOT NULL,
        concept TEXT NOT NULL,
        description TEXT,
        debit REAL NOT NULL DEFAULT 0.0,
        credit REAL NOT NULL DEFAULT 0.0,
        balance REAL NOT NULL DEFAULT 0.0,
        category TEXT NOT NULL DEFAULT '',
        type TEXT NOT NULL DEFAULT '',
        id_category TEXT REFERENCES categories(id)
      );
    `);

    this.db.run(`
      CREATE TABLE IF NOT EXISTS credit_card (
        id TEXT PRIMARY KEY,
        date INTEGER NOT NULL,
        card_number TEXT NOT NULL,
        authorization_number TEXT,
        description TEXT,
        original_amount REAL NOT NULL DEFAULT 0.0,
        amount_uyu REAL NOT NULL DEFAULT 0.0,
        amount_usd REAL NOT NULL DEFAULT 0.0,
        id_category TEXT REFERENCES categories(id),
        type TEXT NOT NULL DEFAULT ''
      );
    `);

    this.createPaymentsTable();

    this.db.run(`
      CREATE TABLE IF NOT EXISTS rules (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL DEFAULT '',
        create_date TEXT NOT NULL DEFAULT '',
        category_to_use TEXT NOT NULL DEFAULT '',
        type TEXT NOT NULL DEFAULT '',
        active INTEGER NOT NULL DEFAULT 1
      );
    `);

    this.migrateTransactions();
    this.migrateCreditCards();
    this.migratePayments();
    this.migrateCategories();
    this.seedCategories();
    this.backfillTransactionCategories();
  }

  private createPaymentsTable(): void {
    if (!this.db) return;

    this.db.run(`
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        date INTEGER NOT NULL,
        transaction_type TEXT NOT NULL DEFAULT '',
        reference_number TEXT NOT NULL DEFAULT '',
        concept TEXT NOT NULL DEFAULT '',
        id_category TEXT REFERENCES categories(id),
        type TEXT NOT NULL DEFAULT '',
        origin TEXT NOT NULL DEFAULT '',
        destination TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT '',
        amount TEXT NOT NULL DEFAULT ''
      );
    `);
  }

  // Databases created before the category/type columns existed get them added
  // in place; CREATE TABLE IF NOT EXISTS alone would leave them behind.
  private migrateTransactions(): void {
    if (!this.db) return;

    const columns = new Set(
      this.select<{ name: string }>('PRAGMA table_info(transactions);').map((row) => row.name),
    );
    const additions: Record<string, string> = {
      category: "TEXT NOT NULL DEFAULT ''",
      type: "TEXT NOT NULL DEFAULT ''",
      id_category: 'TEXT REFERENCES categories(id)',
    };

    for (const [name, definition] of Object.entries(additions)) {
      if (!columns.has(name)) {
        this.db.run(`ALTER TABLE transactions ADD COLUMN \`${name}\` ${definition};`);
      }
    }
  }

  // Credit card charges carry the same category/type fields as transactions;
  // databases created before them get the columns added in place.
  private migrateCreditCards(): void {
    if (!this.db) return;

    const columns = new Set(
      this.select<{ name: string }>('PRAGMA table_info(credit_card);').map((row) => row.name),
    );
    const additions: Record<string, string> = {
      id_category: 'TEXT REFERENCES categories(id)',
      type: "TEXT NOT NULL DEFAULT ''",
    };

    for (const [name, definition] of Object.entries(additions)) {
      if (!columns.has(name)) {
        this.db.run(`ALTER TABLE credit_card ADD COLUMN \`${name}\` ${definition};`);
      }
    }
  }

  // amount moved from REAL to TEXT: rebuild the table so the raw CSV string is
  // stored as-is instead of being coerced to a number. Rebuilt tables already
  // carry the category/type columns; older ones get them added in place.
  private migratePayments(): void {
    if (!this.db) return;

    const amount = this.select<{ name: string; type: string }>('PRAGMA table_info(payments);').find(
      (column) => column.name === 'amount',
    );

    if (amount && amount.type.toUpperCase() !== 'TEXT') {
      this.db.run('ALTER TABLE payments RENAME TO payments_old;');
      this.createPaymentsTable();
      this.db.run(`
        INSERT INTO payments (id, date, transaction_type, reference_number, concept, origin, destination, status, amount)
        SELECT id, date, transaction_type, reference_number, concept, origin, destination, status, CAST(amount AS TEXT)
        FROM payments_old;
      `);
      this.db.run('DROP TABLE payments_old;');
      return;
    }

    const columns = new Set(
      this.select<{ name: string }>('PRAGMA table_info(payments);').map((row) => row.name),
    );
    const additions: Record<string, string> = {
      id_category: 'TEXT REFERENCES categories(id)',
      type: "TEXT NOT NULL DEFAULT ''",
    };

    for (const [name, definition] of Object.entries(additions)) {
      if (!columns.has(name)) {
        this.db.run(`ALTER TABLE payments ADD COLUMN \`${name}\` ${definition};`);
      }
    }
  }

  // A categories table created by an earlier version may lack some columns;
  // CREATE TABLE IF NOT EXISTS would silently leave the old schema in place.
  private migrateCategories(): void {
    if (!this.db) return;

    const columns = new Set(
      this.select<{ name: string }>('PRAGMA table_info(categories);').map((row) => row.name),
    );
    const additions: Record<string, string> = {
      name: "TEXT NOT NULL DEFAULT ''",
      description: 'TEXT',
      icon: 'TEXT',
    };

    for (const [name, definition] of Object.entries(additions)) {
      if (!columns.has(name)) {
        this.db.run(`ALTER TABLE categories ADD COLUMN \`${name}\` ${definition};`);
      }
    }

    // Rows that predate the columns keep the seed label and icon.
    for (const category of DEFAULT_CATEGORIES) {
      this.db.run(
        `UPDATE categories SET name = ?, icon = ? WHERE id = ? AND (name IS NULL OR name = '');`,
        [category.name, category.icon, category.id],
      );
    }
  }

  // Seeds the default categories only when the table is empty, so user edits and
  // deletions survive the next startup.
  private seedCategories(): void {
    if (!this.db) return;

    const [row] = this.select<{ total: number }>('SELECT COUNT(*) AS total FROM categories;');

    if (Number(row?.total ?? 0) > 0) {
      return;
    }

    const stmt = this.db.prepare(
      'INSERT INTO categories (id, name, description, icon) VALUES (?, ?, ?, ?);',
    );

    try {
      for (const category of DEFAULT_CATEGORIES) {
        stmt.run([category.id, category.name, '', category.icon]);
      }
    } finally {
      stmt.free();
    }
  }

  // Links rows created before the relation existed. The old text column is kept
  // untouched so an imported backup is never rewritten.
  private backfillTransactionCategories(): void {
    if (!this.db) return;

    this.db.run(`
      UPDATE transactions
      SET id_category = category
      WHERE (id_category IS NULL OR id_category = '') AND category <> '';
    `);
  }

  private openIDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE_NAME);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async getBufferFromIndexedDB(): Promise<Uint8Array | null> {
    try {
      const idb = await this.openIDB();
      return new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(FILE_KEY);

        request.onsuccess = () => {
          const result = request.result;
          if (!result) {
            resolve(null);
            return;
          }
          // Asegurar que cualquier formato de binario se convierta en Uint8Array
          if (result instanceof Uint8Array) {
            resolve(result);
          } else if (result instanceof ArrayBuffer) {
            resolve(new Uint8Array(result));
          } else {
            // Por si se guardó como un objeto plano con índices numéricos
            resolve(new Uint8Array(Object.values(result)));
          }
        };
        request.onerror = () => reject(request.error);
      });
    } catch (error) {
      console.error('Error leyendo IndexedDB:', error);
      return null;
    }
  }

  private async setBufferInIndexedDB(buffer: Uint8Array): Promise<void> {
    const idb = await this.openIDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const request = store.put(buffer, FILE_KEY);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}
