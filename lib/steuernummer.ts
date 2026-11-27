/** German Steuernummer: 10–13 digits, optional separators. Empty means unset. */
export function isSteuernummer(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (!/^[\d\s./-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "").length;
  return digits >= 10 && digits <= 13;
}
