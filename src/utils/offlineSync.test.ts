import test from 'node:test';
import assert from 'node:assert/strict';
import {
  enqueueOfflineAction,
  markSyncComplete,
  markSyncFailed,
  summarizeQueueByKind,
} from './offlineSync.ts';
import type { OfflineSyncQueueItem } from '../types/domain.ts';

test('enqueueOfflineAction appends new items and coalesces updates onto queued creates', () => {
  let queue: OfflineSyncQueueItem[] = [];

  queue = enqueueOfflineAction(queue, {
    id: 'sync-1',
    entityKind: 'deal',
    operation: 'create',
    collectionPath: 'deals',
    docId: 'deal-abc',
    payload: { id: 'deal-abc', status: 'delegated_to_admin', monthlyRentInr: 35000 },
    label: 'Create deal deal-abc',
    createdAt: '2026-12-15T10:00:00Z',
  });
  assert.equal(queue.length, 1);

  // Subsequent update on same deal before sync merges cleanly into the create
  queue = enqueueOfflineAction(queue, {
    entityKind: 'deal',
    operation: 'update',
    collectionPath: 'deals',
    docId: 'deal-abc',
    payload: { status: 'notice_served' },
    label: 'Serve termination notice',
  });
  assert.equal(queue.length, 1);
  assert.equal(queue[0].operation, 'create');
  assert.equal(queue[0].payload.status, 'notice_served');
  assert.equal(queue[0].payload.monthlyRentInr, 35000);

  // Separate message enqueue does not coalesce into deal
  queue = enqueueOfflineAction(queue, {
    id: 'sync-2',
    entityKind: 'message',
    operation: 'create',
    collectionPath: 'deals/deal-abc/messages',
    docId: 'msg-1',
    payload: { id: 'msg-1', body: 'Sending offline inquiry' },
    label: 'Send message',
  });
  assert.equal(queue.length, 2);

  const summary = summarizeQueueByKind(queue);
  assert.equal(summary.deal, 1);
  assert.equal(summary.message, 1);
});

test('markSyncFailed increments attempts and markSyncComplete removes flushed entries', () => {
  let queue: OfflineSyncQueueItem[] = [
    {
      id: 'q-1',
      entityKind: 'depositOp',
      operation: 'update',
      collectionPath: 'deals/d1/depositOps',
      docId: 'dep-1',
      payload: { tenantConfirmed: true },
      label: 'Confirm deposit',
      createdAt: '2026-12-15T10:00:00Z',
      attempts: 0,
    },
    {
      id: 'q-2',
      entityKind: 'review',
      operation: 'create',
      collectionPath: 'reviews',
      docId: 'rev-9',
      payload: { rating: 5 },
      label: 'Submit review',
      createdAt: '2026-12-15T10:01:00Z',
      attempts: 0,
    },
  ];

  queue = markSyncFailed(queue, 'q-1', 'Network timeout');
  assert.equal(queue[0].attempts, 1);
  assert.equal(queue[0].lastError, 'Network timeout');

  queue = markSyncComplete(queue, ['q-2']);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].id, 'q-1');
});
