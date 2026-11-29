const xof = new Intl.NumberFormat("fr-FR", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
})

export function formatXof(amount: number): string {
  return xof.format(amount)
}
