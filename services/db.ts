
import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type { Creation } from '../types';

const DB_NAME = 'NanoBananaStudioDB';
const DB_VERSION = 1;
const STORE_NAME = 'creations';

interface StudioDB extends DBSchema {
  [STORE_NAME]: {
    key: number;
    value: Creation;
    indexes: { 'timestamp': number };
  };
}

let dbPromise: Promise<IDBPDatabase<StudioDB>> | null = null;

const getDb = (): Promise<IDBPDatabase<StudioDB>> => {
  if (!dbPromise) {
    dbPromise = openDB<StudioDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('timestamp', 'timestamp');
      },
    });
  }
  return dbPromise;
};

export const addCreation = async (creation: Creation): Promise<number> => {
  const db = await getDb();
  return db.add(STORE_NAME, creation);
};

export const getCreations = async (): Promise<Creation[]> => {
  const db = await getDb();
  return db.getAllFromIndex(STORE_NAME, 'timestamp').then(items => items.reverse());
};

export const deleteCreation = async (id: number): Promise<void> => {
    if(!id) return;
    const db = await getDb();
    return db.delete(STORE_NAME, id);
};
