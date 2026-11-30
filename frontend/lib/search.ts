// every word typed must appear in at least one of the fields
export function matches(query: string, ...fields: (string | number | undefined | null)[]) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return q.split(/\s+/).every((word) =>
    fields.some((f) => String(f ?? "").toLowerCase().includes(word))
  );
}