import { useEffect, useState } from 'react'
import { getSyncState, subscribeSyncState, type SyncState } from '@/services/sync/syncState'
import { syncNow } from '@/services/sync/syncEngine'

export function useSyncStatus() {
  const [state, setState] = useState<SyncState>(getSyncState())

  useEffect(() => subscribeSyncState(setState), [])

  return {
    ...state,
    syncNow: () => void syncNow('manual-ui'),
  }
}
