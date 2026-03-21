export interface ContrachequeValores {
  salarioBase?: string
  totalVencimentos?: string
  totalDescontos?: string
  bruto?: string
  liquido?: string
  inss?: string
  irrf?: string
  fgts?: string
  pensaoMilitar?: string
  pensaoAlimentar?: string
  convenioMedico?: string
}

export interface ContrachequeAnalysis {
  cpf: string | null
  matricula: string | null
  competencia: string | null
  nomeProvavel: string | null
  valores: ContrachequeValores
  alertas: string[]
}

const stripAccents = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '')

const MONEY =
  /R\$\s*([\d]{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2})|([\d]{1,3}(?:\.\d{3})*,\d{2})/gi

function formatCpf(digits: string): string {
  const d = digits.replace(/\D/g, '')
  if (d.length !== 11) return digits
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`
}

function findCpfs(text: string): string[] {
  const found = new Set<string>()
  const withMask = /\b(\d{3}\.?\d{3}\.?\d{3}[-.]?\d{2})\b/g
  let m: RegExpExecArray | null
  while ((m = withMask.exec(text)) !== null) {
    const d = m[1].replace(/\D/g, '')
    if (d.length === 11 && !isInvalidCpfDigitPattern(d)) {
      found.add(formatCpf(d))
    }
  }
  const loose = /\b(\d{11})\b/g
  while ((m = loose.exec(text)) !== null) {
    const d = m[1]
    if (!isInvalidCpfDigitPattern(d)) {
      found.add(formatCpf(d))
    }
  }
  return [...found]
}

function isInvalidCpfDigitPattern(d: string): boolean {
  if (d.length !== 11) return true
  if (/^(\d)\1{10}$/.test(d)) return true
  return false
}

function firstMoneyInLine(line: string): string | undefined {
  MONEY.lastIndex = 0
  const m = MONEY.exec(line)
  if (!m) return undefined
  return (m[1] ?? m[2] ?? m[0]).replace(/^R\$\s*/i, '').trim()
}

function lineMatches(line: string, keys: string[]): boolean {
  const n = stripAccents(line).toLowerCase()
  return keys.some((k) => n.includes(stripAccents(k).toLowerCase()))
}

function pickMoneyByKeywords(
  lines: string[],
  keys: string[],
  excludeKeys: string[] = []
): string | undefined {
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    if (excludeKeys.length && lineMatches(line, excludeKeys)) continue
    if (!lineMatches(line, keys)) continue
    const v = firstMoneyInLine(line)
    if (v) return v
  }
  return undefined
}

function findCompetencia(text: string): string | null {
  const t = text.replace(/\s+/g, ' ')
  const patterns = [
    /\b(?:compet[eê]ncia|ref\.?|m[eê]s)\s*[:\s]?\s*(\d{1,2}\s*[/\-]\s*\d{4}|\d{4}\s*[/\-]\s*\d{1,2})\b/i,
    /\b(\d{2}\/\d{4})\b/,
  ]
  for (const re of patterns) {
    const m = t.match(re)
    if (m?.[1]) return m[1].replace(/\s+/g, '')
  }
  return null
}

function findMatricula(lines: string[]): string | null {
  for (const raw of lines) {
    const line = raw.trim()
    if (lineMatches(line, ['matricula', 'matrícula', 'registro', 'funcional'])) {
      const num = line.match(/:?\s*(\d{4,12})\b/)
      if (num) return num[1]
    }
  }
  const m = lines.join('\n').match(/\bmatr[íi]cula\s*[:\s]+\s*(\d{4,12})\b/i)
  return m ? m[1] : null
}

function guessNome(lines: string[]): string | null {
  const skip = /cpf|cnpj|ministerio|prefeitura|secretaria|folha|contracheque|empresa|unidade|orgao|órgão/i
  for (let i = 0; i < Math.min(12, lines.length); i++) {
    const L = lines[i].trim()
    if (L.length < 8 || L.length > 60) continue
    if (skip.test(L)) continue
    if (!/[a-záàâãéêíóôõúç]{4,}/i.test(L)) continue
    if (/\d{3}\.\d{3}\.\d{3}-\d{2}/.test(L)) continue
    if (/^\d+[.,]?\d*$/.test(L)) continue
    return L
  }
  return null
}

export function parseContracheque(rawText: string): ContrachequeAnalysis {
  const text = rawText.replace(/\r\n/g, '\n').trim()
  const lines = text.split(/\n/).map((l) => l.trim())

  const alertas: string[] = []
  if (text.length < 30) {
    alertas.push(
      'Pouco texto extraído. Se o PDF for escaneado, envie como PNG ou JPG para OCR.'
    )
  }

  const cpfs = findCpfs(text)
  const cpf = cpfs[0] ?? null
  if (cpfs.length > 1) {
    alertas.push('Vários CPFs encontrados; exibindo o primeiro.')
  }

  const competencia = findCompetencia(text)
  const matricula = findMatricula(lines)
  const nomeProvavel = guessNome(lines)

  const valores: ContrachequeValores = {}

  const inss = pickMoneyByKeywords(lines, [
    'inss',
    'previdencia',
    'previdência',
    'rgps',
    'contrib prev',
  ])
  if (inss) valores.inss = inss

  const irrf = pickMoneyByKeywords(lines, ['irrf', 'ir retido', 'imposto retido', 'ir fonte'])
  if (irrf) valores.irrf = irrf

  const pensaoMilitar = pickMoneyByKeywords(
    lines,
    [
      'pensao militar',
      'pensão militar',
      'pen militar',
      'pen. militar',
      'pmil',
      'pens militar',
    ],
    ['alimentar', 'alimentíc', 'alimentic']
  )
  if (pensaoMilitar) valores.pensaoMilitar = pensaoMilitar

  const pensaoAlimentar = pickMoneyByKeywords(
    lines,
    [
      'pensao alimentar',
      'pensão alimentar',
      'pens. alimentar',
      'p aliment',
      'alimenticia',
      'alimentícia',
      'pensao jud',
      'pensão jud',
    ],
    ['militar']
  )
  if (pensaoAlimentar) valores.pensaoAlimentar = pensaoAlimentar

  const convenioMedico = pickMoneyByKeywords(
    lines,
    [
      'convenio medico',
      'convênio médico',
      'convenio saude',
      'convênio saúde',
      'plano de saude',
      'plano de saúde',
      'desconto convenio',
      'desc convenio',
      'mensalidade plano',
      'assist medica',
      'assistência médica',
    ],
    ['militar', 'alimentar']
  )
  if (convenioMedico) valores.convenioMedico = convenioMedico

  const fgts = pickMoneyByKeywords(lines, ['fgts'])
  if (fgts) valores.fgts = fgts

  const salarioBase = pickMoneyByKeywords(
    lines,
    ['salario base', 'salário base', 'padrao', 'padrão', 'vencimento base', 'cargo efetivo'],
    ['liquido', 'líquido', 'desconto']
  )
  if (salarioBase) valores.salarioBase = salarioBase

  const bruto = pickMoneyByKeywords(
    lines,
    ['total de vencimentos', 'bruto', 'proventos', 'total venc', 'vencimentos'],
    ['desconto', 'liquido', 'líquido']
  )
  if (bruto) valores.bruto = bruto

  const totalVenc = pickMoneyByKeywords(lines, ['total vencimentos', 'soma vencimentos'])
  if (totalVenc) valores.totalVencimentos = totalVenc

  const totalDesc = pickMoneyByKeywords(lines, ['total descontos', 'soma descontos'])
  if (totalDesc) valores.totalDescontos = totalDesc

  const liquido = pickMoneyByKeywords(lines, [
    'liquido',
    'líquido',
    'valor liquido',
    'valor líquido',
    'a receber',
    'líquido a',
  ])
  if (liquido) valores.liquido = liquido

  const foundAny =
    Object.keys(valores).length > 0 || cpf || competencia || matricula || nomeProvavel
  if (!foundAny && text.length >= 30) {
    alertas.push(
      'Não foi possível mapear campos típicos. Confira o texto bruto ou o layout do holerite.'
    )
  }

  return {
    cpf,
    matricula,
    competencia,
    nomeProvavel,
    valores,
    alertas,
  }
}
