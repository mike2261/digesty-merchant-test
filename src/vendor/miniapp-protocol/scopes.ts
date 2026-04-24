export function scopesCoveredBy(submitted: string[], ceiling: string[]): boolean {
  return submitted.every((s) => ceiling.includes(s));
}
