import { initializeApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { type AplicacaoRecord } from '../types';

const firebaseConfig = {
  apiKey: 'AIzaSyDJCCy-AowhocUnqFIKpzbzmFjqz9Ptd7s',
  authDomain: 'controle-adubacao-cafe-2027.firebaseapp.com',
  projectId: 'controle-adubacao-cafe-2027',
  storageBucket: 'controle-adubacao-cafe-2027.firebasestorage.app',
  messagingSenderId: '245739295230',
  appId: '1:245739295230:web:d5b519a7f94c09a825f0af',
};

const app = initializeApp(firebaseConfig);

export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});

const COLLECTION_NAME = 'aplicacoes_cafe_2027';

export type CloudStatus = 'conectando' | 'online' | 'offline';

function sanitizeForFirestore(record: AplicacaoRecord): Record<string, unknown> {
  return {
    id: record.id,
    insumo: record.insumo,
    setor: record.setor,
    ha: Number(record.ha) || 0,
    peso: Number(record.peso) || 0,
    regua: Number(record.regua) || 0,
    programado: Number(record.programado) || 0,
    data: record.data || '',
    observacao: record.observacao || '',
    createdAt: record.createdAt || new Date().toISOString(),
    status: record.status || 'finalizado',
    synced: Boolean(record.synced),
  };
}

export async function upsertCloudRecord(record: AplicacaoRecord): Promise<void> {
  const ref = doc(db, COLLECTION_NAME, record.id);
  await setDoc(ref, sanitizeForFirestore(record), { merge: true });
}

export async function deleteCloudRecord(id: string): Promise<void> {
  const ref = doc(db, COLLECTION_NAME, id);
  await deleteDoc(ref);
}

/**
 * Subscribes to real-time updates from Cloud Firestore.
 * Automatically migrates any pre-existing localStorage records on first sync
 * so no previously entered records are lost.
 */
export function subscribeCloudRecords(
  localFallback: AplicacaoRecord[],
  onData: (records: AplicacaoRecord[], fromCache: boolean) => void,
  onStatus: (status: CloudStatus) => void
): Unsubscribe {
  let didMigrateLocal = false;

  const colRef = collection(db, COLLECTION_NAME);

  return onSnapshot(
    colRef,
    { includeMetadataChanges: true },
    async (snapshot) => {
      const cloudRecords: AplicacaoRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        cloudRecords.push({
          id: String(d.id || docSnap.id),
          insumo: d.insumo,
          setor: String(d.setor || ''),
          ha: Number(d.ha) || 0,
          peso: Number(d.peso) || 0,
          regua: Number(d.regua) || 0,
          programado: Number(d.programado) || 0,
          data: String(d.data || ''),
          observacao: String(d.observacao || ''),
          createdAt: String(d.createdAt || ''),
          status: d.status === 'em_campo' ? 'em_campo' : 'finalizado',
          synced: Boolean(d.synced),
        });
      });

      const fromCache = snapshot.metadata.fromCache;
      onStatus(fromCache && !navigator.onLine ? 'offline' : 'online');

      // One-time migration of any records previously saved only in localStorage
      if (!didMigrateLocal && !fromCache) {
        didMigrateLocal = true;
        if (localFallback.length > 0) {
          const cloudIds = new Set(cloudRecords.map((r) => r.id));
          const missing = localFallback.filter((r) => r && r.id && !cloudIds.has(r.id));
          if (missing.length > 0) {
            await Promise.all(missing.map((r) => upsertCloudRecord(r).catch(() => {})));
          }
        }
      }

      // Sort newest first
      cloudRecords.sort(
        (a, b) =>
          b.data.localeCompare(a.data) || b.createdAt.localeCompare(a.createdAt)
      );

      onData(cloudRecords, fromCache);
    },
    (err) => {
      console.error('Erro na sincronização em nuvem:', err);
      onStatus('offline');
    }
  );
}
