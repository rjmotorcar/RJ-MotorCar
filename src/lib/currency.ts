export function formatPeso(centavos: number): string {
  const pesos = Math.round(centavos) / 100;
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: pesos % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(pesos);
}

export function pesosToCentavos(pesos: number | string): number {
  const numeric = typeof pesos === 'string' ? Number(pesos) : pesos;
  if (!Number.isFinite(numeric) || numeric < 0) return 0;
  return Math.round(numeric * 100);
}

export function centavosToPesosInput(centavos: number): string {
  return String(Math.round(centavos) / 100);
}
