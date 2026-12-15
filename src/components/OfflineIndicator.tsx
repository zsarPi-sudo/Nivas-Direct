import React from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { OfflineSyncStatus } from '../types/domain';

interface OfflineIndicatorProps {
  syncStatus?: OfflineSyncStatus;
  onManualSync?: () => void;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  syncStatus,
  onManualSync,
}) => {
  const isOnline = useOnlineStatus();
  const pendingCount = syncStatus?.pendingCount ?? 0;
  const isSyncing = syncStatus?.isSyncing ?? false;

  if (isOnline && pendingCount === 0 && !isSyncing) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-sync-banner"
      className="fixed bottom-4 left-4 z-50 flex flex-wrap items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950 shadow-md"
    >
      {!isOnline ? (
        <>
          <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            Offline Mode — Workspace changes are saved locally
            {pendingCount > 0 ? ` (${pendingCount} queued for sync)` : ''}.
          </span>
        </>
      ) : (
        <>
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0 text-blue-900 ${isSyncing ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>
            {isSyncing
              ? `Syncing ${pendingCount} offline workspace change(s)...`
              : `${pendingCount} offline workspace change(s) ready to sync.`}
          </span>
          {onManualSync && !isSyncing && (
            <button
              type="button"
              onClick={onManualSync}
              className="rounded-md bg-blue-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Sync Now
            </button>
          )}
        </>
      )}
    </div>
  );
};
