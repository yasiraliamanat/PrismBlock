export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysBetweenDateKeys(prevKey: string, nextKey: string): number {
  const [py, pm, pd] = prevKey.split('-').map(Number);
  const [ny, nm, nd] = nextKey.split('-').map(Number);
  if (!py || !pm || !pd || !ny || !nm || !nd) return 999;
  const t1 = Date.UTC(py, pm - 1, pd);
  const t2 = Date.UTC(ny, nm - 1, nd);
  return Math.round((t2 - t1) / (24 * 60 * 60 * 1000));
}
