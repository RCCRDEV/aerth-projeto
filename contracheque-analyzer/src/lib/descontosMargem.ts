import type { ContrachequeValores } from './parseContracheque'

export function parseMoneyBrToNumber(raw: string | undefined): number | null {
  if (!raw?.trim()) return null
  const s = raw.replace(/\s/g, '').replace(/R\$\s*/i, '')
  if (!s) return null
  const normalized = s.includes('.') && s.includes(',')
    ? s.replace(/\./g, '').replace(',', '.')
    : s.replace(',', '.')
  const n = Number.parseFloat(normalized)
  return Number.isFinite(n) ? n : null
}

export function somaDescontosObrigatoriosMargem(v: ContrachequeValores): number {
  const prev = parseMoneyBrToNumber(v.inss) ?? 0
  const pmil = parseMoneyBrToNumber(v.pensaoMilitar) ?? 0
  const ir = parseMoneyBrToNumber(v.irrf) ?? 0
  return prev + pmil + ir
}

export function formatMoneyBr(n: number): string {
  return n.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
