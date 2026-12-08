import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { getMissingFirebaseEnvKeys, isFirebaseConfigured, requireFirestore } from '../firebase';
import { AppDatabase } from '../types/cahayaGizi';

const BACKUP_COLLECTION = 'backups';
const BACKUP_DOC_ID = 'latest';
const META_STORAGE_KEY = 'cahaya_gizi_cloud_backup_meta_v1';

const CLIENT_SESSION_ID =
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const ownWriteIds = new Set<string>();

function rememberOwnWriteId(writeId: string): void {
  ownWriteIds.add(writeId);
  if (ownWriteIds.size > 30) {
    const oldest = ownWriteIds.values().next().value;
    if (oldest) ownWriteIds.delete(oldest);
  }
}

export interface CloudBackupMeta {
  updatedAtIso: string;
  updatedBy?: string;
}

export interface BackupToFirebaseOptions {
  updatedBy?: string;
  pengurus?: unknown[];
}

export interface RestoreBackupResult {
  data: AppDatabase;
  pengurus?: unknown[];
  updatedAtIso: string | null;
  updatedBy?: string;
}

export interface CloudSnapshotEvent {
  exists: boolean;
  isFromSelf: boolean;
  hasPendingWrites: boolean;
  data?: AppDatabase;
  pengurus?: unknown[];
  meta: CloudBackupMeta | null;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefined(val);
      }
    }
    return out as T;
  }
  return value;
}

function resolveTimestampIso(rawUpdatedAt: unknown, fallbackIso?: unknown): string | null {
  if (rawUpdatedAt instanceof Timestamp) {
    return rawUpdatedAt.toDate().toISOString();
  }
  if (
    rawUpdatedAt &&
    typeof rawUpdatedAt === 'object' &&
    'toDate' in rawUpdatedAt &&
    typeof (rawUpdatedAt as { toDate: () => Date }).toDate === 'function'
  ) {
    try {
      return (rawUpdatedAt as { toDate: () => Date }).toDate().toISOString();
    } catch {
      // ignore invalid timestamp
    }
  }
  if (typeof rawUpdatedAt === 'string' && rawUpdatedAt.trim()) {
    return rawUpdatedAt;
  }
  if (typeof fallbackIso === 'string' && fallbackIso.trim()) {
    return fallbackIso;
  }
  return null;
}

export function formatFirebaseErrorMessage(err: unknown): string {
  const missing = getMissingFirebaseEnvKeys();
  if (missing.length > 0) {
    return `Konfigurasi Firebase belum diisi (${missing.join(', ')}). Tambahkan di file .env atau Environment Variables Vercel.`;
  }

  if (err && typeof err === 'object') {
    const code = 'code' in err ? String((err as { code?: unknown }).code || '') : '';
    const message = 'message' in err ? String((err as { message?: unknown }).message || '') : '';

    if (code === 'permission-denied' || message.includes('PERMISSION_DENIED')) {
      return 'Akses ditolak oleh Firestore Security Rules. Pastikan aturan Firestore mengizinkan akses koleksi "backups/latest".';
    }
    if (
      code === 'unavailable' ||
      message.toLowerCase().includes('offline') ||
      message.toLowerCase().includes('network')
    ) {
      return 'Tidak dapat terhubung ke Cloud Firestore. Periksa koneksi internet dan konfigurasi project Firebase Anda.';
    }
    if (code === 'invalid-argument' || message.toLowerCase().includes('exceeds the maximum')) {
      return 'Ukuran data melebihi batas dokumen Firestore (1 MB) atau terdapat format data yang tidak valid.';
    }
    if (code === 'not-found') {
      return 'Database Firestore belum dibuat pada project Firebase ini. Aktifkan Cloud Firestore di Firebase Console.';
    }
    if (message) {
      return message;
    }
  }

  return 'Terjadi kesalahan saat berkomunikasi dengan Firebase Cloud Firestore.';
}

export function getCachedCloudBackupMeta(): CloudBackupMeta | null {
  try {
    const raw = localStorage.getItem(META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CloudBackupMeta>;
    if (parsed && typeof parsed.updatedAtIso === 'string' && parsed.updatedAtIso) {
      return {
        updatedAtIso: parsed.updatedAtIso,
        updatedBy: parsed.updatedBy,
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveCachedCloudBackupMeta(meta: CloudBackupMeta): void {
  try {
    localStorage.setItem(META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage quota errors
  }
}

export async function backupToFirebase(
  data: AppDatabase,
  options?: BackupToFirebaseOptions
): Promise<CloudBackupMeta> {
  try {
    const firestore = requireFirestore();
    const clientIso = new Date().toISOString();
    const updatedBy = options?.updatedBy || 'Admin';
    const writeId = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    rememberOwnWriteId(writeId);

    const payload = stripUndefined({
      data,
      ...(options?.pengurus ? { pengurus: options.pengurus } : {}),
      updatedAt: serverTimestamp(),
      updatedAtIso: clientIso,
      updatedBy,
      clientId: CLIENT_SESSION_ID,
      writeId,
      version: 'sitaka-v1',
    });

    await setDoc(doc(firestore, BACKUP_COLLECTION, BACKUP_DOC_ID), payload);

    const meta: CloudBackupMeta = {
      updatedAtIso: clientIso,
      updatedBy,
    };
    saveCachedCloudBackupMeta(meta);
    return meta;
  } catch (err) {
    throw new Error(formatFirebaseErrorMessage(err));
  }
}

export async function restoreFromFirebase(): Promise<RestoreBackupResult> {
  try {
    const firestore = requireFirestore();
    const snapshot = await getDoc(doc(firestore, BACKUP_COLLECTION, BACKUP_DOC_ID));

    if (!snapshot.exists()) {
      throw new Error(
        'Belum ada data backup di Cloud Firestore (dokumen backups/latest belum tersedia).'
      );
    }

    const raw = snapshot.data() as Record<string, unknown>;
    const restoredData = raw?.data as AppDatabase | undefined;
    if (!restoredData || !Array.isArray(restoredData.dapur)) {
      throw new Error('Format data backup di Firestore tidak valid atau rusak.');
    }

    const updatedAtIso = resolveTimestampIso(raw.updatedAt, raw.updatedAtIso);
    const updatedBy = typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined;

    if (updatedAtIso) {
      saveCachedCloudBackupMeta({ updatedAtIso, updatedBy });
    }

    return {
      data: restoredData,
      pengurus: Array.isArray(raw.pengurus) ? (raw.pengurus as unknown[]) : undefined,
      updatedAtIso,
      updatedBy,
    };
  } catch (err) {
    throw new Error(formatFirebaseErrorMessage(err));
  }
}

export async function fetchCloudBackupMeta(): Promise<CloudBackupMeta | null> {
  if (!isFirebaseConfigured()) {
    return getCachedCloudBackupMeta();
  }
  try {
    const firestore = requireFirestore();
    const snapshot = await getDoc(doc(firestore, BACKUP_COLLECTION, BACKUP_DOC_ID));
    if (!snapshot.exists()) return null;
    const raw = snapshot.data() as Record<string, unknown>;
    const updatedAtIso = resolveTimestampIso(raw.updatedAt, raw.updatedAtIso);
    if (!updatedAtIso) return null;
    const meta: CloudBackupMeta = {
      updatedAtIso,
      updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    };
    saveCachedCloudBackupMeta(meta);
    return meta;
  } catch {
    return getCachedCloudBackupMeta();
  }
}

export function subscribeToCloudBackup(
  onUpdate: (event: CloudSnapshotEvent) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured()) {
    return () => {};
  }

  let firestore;
  try {
    firestore = requireFirestore();
  } catch (err) {
    if (onError) {
      onError(new Error(formatFirebaseErrorMessage(err)));
    }
    return () => {};
  }

  const docRef = doc(firestore, BACKUP_COLLECTION, BACKUP_DOC_ID);
  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onUpdate({
          exists: false,
          isFromSelf: false,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
          meta: null,
        });
        return;
      }

      const raw = snapshot.data() as Record<string, unknown>;
      const updatedAtIso = resolveTimestampIso(raw.updatedAt, raw.updatedAtIso);
      const updatedBy = typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined;
      const meta: CloudBackupMeta | null = updatedAtIso
        ? { updatedAtIso, updatedBy }
        : null;

      if (meta) {
        saveCachedCloudBackupMeta(meta);
      }

      const writeId = typeof raw.writeId === 'string' ? raw.writeId : '';
      const clientId = typeof raw.clientId === 'string' ? raw.clientId : '';
      const isFromSelf =
        snapshot.metadata.hasPendingWrites ||
        clientId === CLIENT_SESSION_ID ||
        (writeId !== '' && ownWriteIds.has(writeId));

      const rawData = raw?.data as AppDatabase | undefined;
      const validData =
        rawData && Array.isArray(rawData.dapur) ? rawData : undefined;

      onUpdate({
        exists: true,
        isFromSelf,
        hasPendingWrites: snapshot.metadata.hasPendingWrites,
        data: validData,
        pengurus: Array.isArray(raw.pengurus) ? (raw.pengurus as unknown[]) : undefined,
        meta,
      });
    },
    (err) => {
      if (onError) {
        onError(new Error(formatFirebaseErrorMessage(err)));
      }
    }
  );
}
