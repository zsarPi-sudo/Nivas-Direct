import type { OfflineSyncEntityKind, OfflineSyncQueueItem } from '../types/domain';

export const OFFLINE_QUEUE_STORAGE_KEY = 'nivasdirect_offline_sync_queue_v1';
export const OFFLINE_LAST_SYNC_STORAGE_KEY = 'nivasdirect_last_sync_at_v1';

export function enqueueOfflineAction(
  queue: OfflineSyncQueueItem[],
  item: Omit<OfflineSyncQueueItem, 'id' | 'createdAt' | 'attempts'> & {
    id?: string;
    createdAt?: string;
  }
): OfflineSyncQueueItem[] {
  const docId = item.docId;
  const collectionPath = item.collectionPath;
  const now = item.createdAt || new Date().toISOString();
  const id = item.id || `sync-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  // Coalesce repeated updates to the same document in queue so replay stays minimal & ordered
  const existingIndex = queue.findIndex(
    (entry) =>
      entry.collectionPath === collectionPath &&
      entry.docId === docId &&
      entry.entityKind === item.entityKind
  );

  if (existingIndex >= 0) {
    const existing = queue[existingIndex];
    if (existing.operation === 'create' && item.operation === 'update') {
      const mergedPayload = { ...existing.payload, ...item.payload };
      const updated = [...queue];
      updated[existingIndex] = {
        ...existing,
        payload: mergedPayload,
        label: item.label || existing.label,
      };
      return updated;
    }
    if (existing.operation === 'update' && item.operation === 'update') {
      const updated = [...queue];
      updated[existingIndex] = {
        ...existing,
        payload: { ...existing.payload, ...item.payload },
        label: item.label || existing.label,
      };
      return updated;
    }
  }

  return [
    ...queue,
    {
      id,
      entityKind: item.entityKind,
      operation: item.operation,
      collectionPath,
      docId,
      payload: item.payload,
      label: item.label,
      createdAt: now,
      attempts: 0,
    },
  ];
}

export function markSyncComplete(
  queue: OfflineSyncQueueItem[],
  syncedIds: string[]
): OfflineSyncQueueItem[] {
  if (syncedIds.length === 0) return queue;
  const completed = new Set(syncedIds);
  return queue.filter((item) => !completed.has(item.id));
}

export function markSyncFailed(
  queue: OfflineSyncQueueItem[],
  itemId: string,
  errorMessage: string
): OfflineSyncQueueItem[] {
  return queue.map((item) =>
    item.id === itemId
      ? {
          ...item,
          attempts: item.attempts + 1,
          lastError: errorMessage,
        }
      : item
  );
}

export function summarizeQueueByKind(
  queue: OfflineSyncQueueItem[]
): Partial<Record<OfflineSyncEntityKind, number>> {
  const counts: Partial<Record<OfflineSyncEntityKind, number>> = {};
  for (const item of queue) {
    counts[item.entityKind] = (counts[item.entityKind] || 0) + 1;
  }
  return counts;
}

export function loadOfflineQueueFromStorage(storage: Storage | null | undefined): OfflineSyncQueueItem[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineSyncQueueItem[]) : [];
  } catch {
    return [];
  }
}

export function saveOfflineQueueToStorage(
  storage: Storage | null | undefined,
  queue: OfflineSyncQueueItem[]
): void {
  if (!storage) return;
  try {
    storage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearOfflineSyncStorage(storage: Storage | null | undefined): void {
  if (!storage) return;
  try {
    storage.removeItem(OFFLINE_QUEUE_STORAGE_KEY);
    storage.removeItem(OFFLINE_LAST_SYNC_STORAGE_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}
