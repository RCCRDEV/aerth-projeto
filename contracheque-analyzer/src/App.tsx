import { useCallback, useRef, useState } from 'react'
import { isImage } from './lib/fileTypes'
import {
  formatMoneyBr,
  somaDescontosObrigatoriosMargem,
} from './lib/descontosMargem'
import { parseContracheque, type ContrachequeAnalysis } from './lib/parseContracheque'
import {
  SITE_PRINCIPAL_LABEL,
  SITE_PRINCIPAL_NAME,
  SITE_PRINCIPAL_URL,
  SITE_PRINCIPAL_URL_DISPLAY,
} from './siteConfig'
import './App.css'

type Status = 'idle' | 'reading' | 'done' | 'error'

function ValorRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <div className="valor-row">
      <span className="valor-label">{label}</span>
      <span className="valor-num">R$ {value}</span>
    </div>
  )
}

function IconUpload() {
  return (
    <svg className="drop-ico" viewBox="0 0 48 48" fill="none" aria-hidden>
      <path
        d="M24 8v20m0 0l-6-6m6 6l6-6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 32v4a4 4 0 004 4h24a4 4 0 004-4v-4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconScale() {
  return (
    <svg className="logo-ico" viewBox="0 0 40 40" fill="none" aria-hidden>
      <circle cx="20" cy="20" r="18" stroke="currentColor" strokeWidth="1.4" />
      <path d="M20 6v28M12 26h16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="14" cy="14" r="3" fill="currentColor" />
      <circle cx="26" cy="14" r="3" fill="currentColor" />
    </svg>
  )
}

function IconShield() {
  return (
    <svg className="feat-ico" viewBox="0 0 32 32" fill="none" aria-hidden>
      <path
        d="M16 4l10 4v9c0 6-4.2 11.4-10 12-5.8-.6-10-6-10-12V8l10-4z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M11 16l4 4 7-8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export default function App() {
  const inputRef = useRef<HTMLInputElement>(null)
  const ferramentaRef = useRef<HTMLElement>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [fileName, setFileName] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [ocrProgress, setOcrProgress] = useState(0)
  const [ocrStatus, setOcrStatus] = useState('')
  const [analysis, setAnalysis] = useState<ContrachequeAnalysis | null>(null)
  const [rawText, setRawText] = useState('')
  const [source, setSource] = useState<'pdf' | 'ocr' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showRaw, setShowRaw] = useState(false)

  const scrollToTool = () => {
    ferramentaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setTimeout(() => inputRef.current?.focus(), 450)
  }

  const processFile = useCallback(async (file: File) => {
    setError(null)
    setAnalysis(null)
    setRawText('')
    setSource(null)
    setOcrProgress(0)
    setOcrStatus('')
    setFileName(file.name)
    setStatus('reading')

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return isImage(file) ? URL.createObjectURL(file) : null
    })

    const onOcr = (msg: { status: string; progress?: number }) => {
      if (msg.status === 'recognizing text' && typeof msg.progress === 'number') {
        setOcrProgress(Math.round(msg.progress * 100))
        setOcrStatus('Lendo imagem (OCR)…')
      } else if (msg.status === 'loading tesseract core') {
        setOcrStatus('Carregando motor de OCR…')
      } else if (msg.status === 'initializing tesseract') {
        setOcrStatus('Inicializando…')
      } else if (msg.status === 'loading language traineddata') {
        setOcrStatus('Baixando idioma (primeira vez pode demorar)…')
      }
    }

    try {
      const { extractTextFromFile } = await import('./lib/extractText')
      const { source: src, text } = await extractTextFromFile(
        file,
        isImage(file) ? onOcr : undefined
      )
      setSource(src)
      setRawText(text)
      setAnalysis(parseContracheque(text))
      setStatus('done')
    } catch (e) {
      setStatus('error')
      setError(e instanceof Error ? e.message : 'Falha ao processar o arquivo.')
    } finally {
      setOcrProgress(0)
      setOcrStatus('')
    }
  }, [])

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) void processFile(f)
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files?.[0]
    if (f) void processFile(f)
  }

  return (
    <div className="app">
      <a href="#ferramenta" className="skip-link">
        Ir para análise do contracheque
      </a>

      <header className="site-top">
        <div className="wrap nav-bar">
          <a href="#inicio" className="nav-brand">
            <span className="nav-logo" aria-hidden>
              <IconScale />
            </span>
            <span className="nav-brand-text">
              <span className="nav-brand-name">Analisador de contracheque</span>
              <span className="nav-brand-tag">PDF · OCR · 100% no seu aparelho</span>
            </span>
          </a>
          <nav className="nav-links" aria-label="Principal">
            <a href="#inicio">Início</a>
            <a href="#ferramenta">Análise</a>
            <a href="#contexto">Contexto</a>
            <a href="#fundamentos">Margem</a>
            <a href={SITE_PRINCIPAL_URL} target="_blank" rel="noopener noreferrer">
              {SITE_PRINCIPAL_NAME}
            </a>
          </nav>
          <button type="button" className="btn btn-gold nav-cta" onClick={scrollToTool}>
            Enviar holerite
          </button>
        </div>
      </header>

      <section id="inicio" className="hero">
        <div className="hero-glow" aria-hidden />
        <div className="wrap hero-inner">
          <p className="hero-kicker">Ferramenta de apoio · margem consignável · ARMC · superendividamento</p>
          <h1 className="hero-title">
            Leitura automática do contracheque no seu computador.
            <span className="hero-title-accent">
              Extração de texto, valores sugeridos e base de descontos obrigatórios para estudo de
              margem (35% / 40% com RMC, conforme o caso).
            </span>
          </h1>
          <p className="hero-lead">
            Ideal para rodar como <strong>aplicativo local</strong> (navegador ou empacotado com
            Electron). O arquivo <strong>não é enviado</strong> a servidores: PDF com texto nativo ou
            imagem com OCR em português. O conteúdo institucional, equipe e contatos estão no site da{' '}
            <strong>{SITE_PRINCIPAL_NAME}</strong> — aqui fica só a ferramenta de leitura do holerite.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-light btn-lg" onClick={scrollToTool}>
              Analisar contracheque
            </button>
            <a href={SITE_PRINCIPAL_URL} className="btn btn-outline-light btn-lg" target="_blank" rel="noopener noreferrer">
              {SITE_PRINCIPAL_LABEL}
            </a>
          </div>
        </div>
      </section>

      <section className="trust-strip" aria-label="Diferenciais">
        <div className="wrap trust-grid">
          <div className="trust-item">
            <IconShield />
            <div>
              <strong>Privacidade</strong>
              <span>Processamento local: holerite não sai do dispositivo.</span>
            </div>
          </div>
          <div className="trust-item">
            <svg className="feat-ico" viewBox="0 0 32 32" fill="none" aria-hidden>
              <rect x="6" y="10" width="20" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10 10V8a6 6 0 0112 0v2" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <div>
              <strong>PDF e imagem</strong>
              <span>Texto selecionável no PDF; PNG/JPG/WebP com OCR quando necessário.</span>
            </div>
          </div>
          <div className="trust-item">
            <svg className="feat-ico" viewBox="0 0 32 32" fill="none" aria-hidden>
              <path d="M8 26V10l8-5 8 5v16" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M12 26V16h8v10" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <div>
              <strong>Margem na folha</strong>
              <span>Soma só previdência, pensão militar e IR; convênio e pensão alimentar fora desse núcleo.</span>
            </div>
          </div>
        </div>
      </section>

      <main>
        <section id="ferramenta" ref={ferramentaRef} className="section section-tool">
          <div className="wrap">
            <header className="section-head">
              <span className="section-bar" aria-hidden />
              <div>
                <h2 className="section-title">Envie o contracheque</h2>
                <p className="section-sub">
                  Arraste o arquivo ou clique na área abaixo. Os campos são preenchidos por leitura
                  automática do texto — sempre valide no PDF ou no papel.
                </p>
              </div>
            </header>

            <div className="tool-card">
              <input
                ref={inputRef}
                type="file"
                accept=".pdf,image/png,image/jpeg,image/webp,image/gif,image/bmp"
                className="sr-only"
                onChange={onInputChange}
              />
              <div
                className="dropzone"
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDrop}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    inputRef.current?.click()
                  }
                }}
                onClick={() => inputRef.current?.click()}
              >
                <IconUpload />
                <p className="dropzone-title">Solte o holerite aqui ou clique para escolher</p>
                <p className="dropzone-hint">PDF com texto ou imagem (PNG, JPG, WebP) para OCR</p>
              </div>

              {status === 'reading' && (
                <div className="progress-block" aria-live="polite">
                  {ocrStatus && <p className="progress-label">{ocrStatus}</p>}
                  {ocrProgress > 0 && (
                    <div className="progress-bar" role="progressbar" aria-valuenow={ocrProgress}>
                      <div className="progress-fill" style={{ width: `${ocrProgress}%` }} />
                    </div>
                  )}
                  {!ocrStatus && <p className="progress-label">Extraindo texto…</p>}
                </div>
              )}

              {error && (
                <div className="banner error" role="alert">
                  {error}
                </div>
              )}

              {fileName && status === 'done' && (
                <p className="file-meta">
                  <span className="file-pill">{fileName}</span>
                  {source && (
                    <span className="file-source">
                      {source === 'pdf' ? 'Texto do PDF' : 'OCR'}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
        </section>

        {status === 'done' && analysis && (
          <section className="section section-results">
            <div className="wrap">
              <header className="section-head">
                <span className="section-bar" aria-hidden />
                <div>
                  <h2 className="section-title">Resultado</h2>
                  <p className="section-sub">
                    Valores estimados a partir do texto extraído. Não substitui conferência humana nem
                    parecer jurídico.
                  </p>
                </div>
              </header>

              {analysis.alertas.length > 0 && (
                <ul className="alertas">
                  {analysis.alertas.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              )}

              <div className="grid-dados">
                <article className="card-elevated">
                  <h3 className="card-title-tool">Identificação</h3>
                  <dl className="kv">
                    <dt>CPF</dt>
                    <dd>{analysis.cpf ?? '—'}</dd>
                    <dt>Competência</dt>
                    <dd>{analysis.competencia ?? '—'}</dd>
                    <dt>Matrícula</dt>
                    <dd>{analysis.matricula ?? '—'}</dd>
                    <dt>Nome (estimativa)</dt>
                    <dd>{analysis.nomeProvavel ?? '—'}</dd>
                  </dl>
                </article>
                <article className="card-elevated">
                  <h3 className="card-title-tool">Valores detectados</h3>
                  <div className="valores">
                    <ValorRow label="Salário / base" value={analysis.valores.salarioBase} />
                    <ValorRow
                      label="Bruto / vencimentos"
                      value={analysis.valores.bruto ?? analysis.valores.totalVencimentos}
                    />
                    <ValorRow label="Total descontos" value={analysis.valores.totalDescontos} />
                    <ValorRow label="INSS / previdência" value={analysis.valores.inss} />
                    <ValorRow label="Pensão militar" value={analysis.valores.pensaoMilitar} />
                    <ValorRow label="IRRF" value={analysis.valores.irrf} />
                    <ValorRow label="Pensão alimentar (ref.)" value={analysis.valores.pensaoAlimentar} />
                    <ValorRow label="Convênio / plano (ref.)" value={analysis.valores.convenioMedico} />
                    <ValorRow label="FGTS" value={analysis.valores.fgts} />
                    <ValorRow label="Líquido" value={analysis.valores.liquido} />
                  </div>
                </article>
              </div>

              <article className="card-margem-tool">
                <h3 className="card-title-tool card-title-gold-tool">Descontos obrigatórios (base margem)</h3>
                <p className="margem-rule-tool">
                  Para o cálculo usual de <strong>obrigatórios</strong> na margem entram apenas{' '}
                  <strong>previdência</strong>, <strong>pensão militar</strong> e <strong>IR</strong>.
                  <strong> Não entram</strong> convênio médico nem pensão alimentar (só referência acima,
                  se lidos).
                </p>
                <div className="valores">
                  <ValorRow label="Previdência" value={analysis.valores.inss} />
                  <ValorRow label="Pensão militar" value={analysis.valores.pensaoMilitar} />
                  <ValorRow label="IRRF" value={analysis.valores.irrf} />
                </div>
                <div className="margem-total-tool">
                  <span className="valor-label">Total obrigatórios (margem)</span>
                  <span className="valor-num-tool">
                    R$ {formatMoneyBr(somaDescontosObrigatoriosMargem(analysis.valores))}
                  </span>
                </div>
              </article>

              <p className="disclaimer-tool">
                Leitura heurística: holerites diferem entre órgãos. Use como apoio à análise técnica.
              </p>

              {previewUrl && (
                <article className="card-elevated card-preview-tool">
                  <h3 className="card-title-tool">Pré-visualização</h3>
                  <img src={previewUrl} alt="Prévia do arquivo" className="preview-img-tool" />
                </article>
              )}

              <div className="card-elevated card-raw-tool">
                <button
                  type="button"
                  className="ghost-btn-tool"
                  onClick={() => setShowRaw((v) => !v)}
                  aria-expanded={showRaw}
                >
                  {showRaw ? 'Ocultar' : 'Ver'} texto bruto extraído
                </button>
                {showRaw && (
                  <pre className="raw-text-tool" tabIndex={0}>
                    {rawText || '(vazio)'}
                  </pre>
                )}
              </div>
            </div>
          </section>
        )}

        <section id="contexto" className="section section-light">
          <div className="wrap">
            <header className="section-head">
              <span className="section-bar" aria-hidden />
              <div>
                <h2 className="section-title">Para que serve esta análise</h2>
                <p className="section-sub">
                  Apoio rápido a profissionais e clientes na triagem de documentos — em especial
                  quando se estuda <strong>ARMC</strong>, limites de <strong>margem consignada</strong>{' '}
                  (incluindo <strong>RMC</strong>) ou enquadramento em{' '}
                  <strong>superendividamento</strong> (Lei 14.181/2021), sempre com confirmação
                  documental.
                </p>
              </div>
            </header>
            <div className="cards-3">
              <article className="card-pro">
                <span className="card-num">01</span>
                <h3>Margem e consignados</h3>
                <p>
                  Parcelas e percentuais sobre a renda disponível, em linha com regras do benefício ou
                  vínculo.
                </p>
              </article>
              <article className="card-pro">
                <span className="card-num">02</span>
                <h3>ARMC e RMC</h3>
                <p>
                  Repactuação da margem e cartão consignado exigem leitura correta do holerite e dos
                  contratos.
                </p>
              </article>
              <article className="card-pro">
                <span className="card-num">03</span>
                <h3>Superendividamento</h3>
                <p>
                  Visão integrada da renda e dos compromissos, incluindo créditos fora da folha quando
                  aplicável.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="fundamentos" className="section section-cream">
          <div className="wrap">
            <header className="section-head">
              <span className="section-bar" aria-hidden />
              <div>
                <h2 className="section-title">Rubricas e margem (referência)</h2>
                <p className="section-sub">
                  Classificação típica em estudos de margem — o caso concreto e o regime do servidor
                  prevalecem.
                </p>
              </div>
            </header>
            <div className="table-wrap">
              <table className="data-table">
                <caption className="sr-only">Referência de rubricas na folha</caption>
                <thead>
                  <tr>
                    <th scope="col">Categoria</th>
                    <th scope="col">Exemplos</th>
                    <th scope="col">Na análise de margem</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Obrigatórios (núcleo usual)</td>
                    <td>Previdência, pensão militar se houver, IR retido</td>
                    <td>Integram a soma de compulsórios nesta ferramenta.</td>
                  </tr>
                  <tr>
                    <td>Fora desse núcleo</td>
                    <td>Convênio, pensão alimentar em folha, outros acordos</td>
                    <td>Podem aparecer como referência; não entram no total &quot;obrigatórios margem&quot; aqui.</td>
                  </tr>
                  <tr>
                    <td>Consignado / RMC</td>
                    <td>Empréstimo consignado, cartão consignado</td>
                    <td>Limitados a percentuais legais; conferir contrato e órgão pagador.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="table-note">Tabela educativa. Não substitui parecer individualizado.</p>
          </div>
        </section>

        <section className="section section-quote">
          <div className="wrap quote-inner">
            <blockquote>
              <p>
                A leitura correta do contracheque é o ponto de partida para qualquer estratégia de
                repactuação ou defesa do consumidor.
              </p>
            </blockquote>
          </div>
        </section>

        <section className="section-privacy">
          <div className="wrap site-link-band">
            <span className="section-bar light" aria-hidden />
            <h2 className="privacy-title">{SITE_PRINCIPAL_NAME}</h2>
            <p className="contact-lead">
              Esta página é a <strong>ferramenta de análise de contracheque</strong>. Para conhecer o
              escritório, serviços, equipe e entrar em contato, acesse o site principal.
            </p>
            <a
              href={SITE_PRINCIPAL_URL}
              className="btn btn-gold btn-lg site-link-cta"
              target="_blank"
              rel="noopener noreferrer"
            >
              {SITE_PRINCIPAL_LABEL}
            </a>
            <p className="site-link-url">
              <a
                href={SITE_PRINCIPAL_URL}
                className="site-url-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                {SITE_PRINCIPAL_URL_DISPLAY}
              </a>
            </p>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <p className="footer-brand">Analisador de contracheque</p>
            <p className="footer-muted">
              Ferramenta de leitura local de holerites. Site principal:{' '}
              <a href={SITE_PRINCIPAL_URL} target="_blank" rel="noopener noreferrer">
                {SITE_PRINCIPAL_URL_DISPLAY}
              </a>
              . Para gerar executável (.exe), use Electron ou Tauri sobre este build.
            </p>
          </div>
          <div className="footer-links">
            <a href="#inicio">Início</a>
            <a href="#ferramenta">Análise</a>
            <a href="#fundamentos">Margem</a>
            <a href={SITE_PRINCIPAL_URL} target="_blank" rel="noopener noreferrer">
              {SITE_PRINCIPAL_NAME}
            </a>
          </div>
        </div>
        <div className="footer-bar">
          <div className="wrap">
            © {new Date().getFullYear()} Ferramenta de apoio. Não constitui consulta jurídica.
          </div>
        </div>
      </footer>
    </div>
  )
}
