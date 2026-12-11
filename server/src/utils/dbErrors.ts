/** True for MySQL's "duplicate entry" error, i.e. a UNIQUE key stopped an insert or update. */
export function isDuplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'ER_DUP_ENTRY';
}
