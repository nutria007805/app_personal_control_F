/**
 * Control optimista de versiones para sync.
 * - baseVersion: versión que el cliente leyó antes de editar
 * - remoteVersion: versión actual en servidor (null si no existe)
 */
export function hasVersionConflict(baseVersion: number, remoteVersion: number | null): boolean {
  if (remoteVersion === null) return false
  return remoteVersion !== baseVersion
}

export function nextVersion(baseVersion: number): number {
  return Math.max(0, Math.trunc(baseVersion)) + 1
}
