import type { SyncStatus } from '@/types/domain'

export interface SyncState {
  status: SyncStatus
  pendingCount: number
  lastSyncAt: string | null
  lastError: string | null
}

type Listener = (state: SyncState) => void

let state: SyncState = {
  status: navigator.onLine ? 'synced' : 'offline',
  pendingCount: 0,
  lastSyncAt: null,
  lastError: null,
}

const listeners = new Set<Listener>()

export function getSyncState(): SyncState {
  return state
}

export function setSyncState(patch: Partial<SyncState>): void {
  state = { ...state, ...patch }
  listeners.forEach((l) => l(state))
}

export function subscribeSyncState(listener: Listener): () => void {
  listeners.add(listener)
  listener(state)
  return () => listeners.delete(listener)
}
