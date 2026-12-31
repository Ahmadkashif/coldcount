/** ISO 6346: four letters, six digits and a check digit. */
export function containerNumber(text: string): { number: string; ok: boolean } {
  const number = text.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!/^[A-Z]{3}[UJZ]\d{7}$/.test(number)) return { number, ok: false };
  // Letters run from 10 and skip multiples of 11.
  const value = (c: string) => { if (/\d/.test(c)) return +c; const n = c.charCodeAt(0) - 65 + 10; return n + (n > 10 ? 1 : 0) + (n > 20 ? 1 : 0) + (n > 30 ? 1 : 0); };
  const sum = [...number.slice(0, 10)].reduce((s, c, i) => s + value(c) * 2 ** i, 0);
  return { number, ok: (sum % 11) % 10 === +number[10] };
}
