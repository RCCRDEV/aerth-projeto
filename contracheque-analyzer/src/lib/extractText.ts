import Tesseract from 'tesseract.js'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { isImage, isPdf } from './fileTypes'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export { isImage, isPdf } from './fileTypes'

export async function extractTextFromPdf(file: File): Promise<string> {
  const data = new Uint8Array(await file.arrayBuffer())
  const loadingTask = pdfjsLib.getDocument({ data, useWorkerFetch: false })
  const pdf = await loadingTask.promise
  const parts: string[] = []

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p)
    const content = await page.getTextContent()
    let chunk = ''
    for (const item of content.items) {
      if (!('str' in item)) continue
      chunk += item.str
      if ('hasEOL' in item && item.hasEOL) chunk += '\n'
      else if (item.str && !/\s$/.test(item.str)) chunk += ' '
    }
    parts.push(chunk.trimEnd())
  }

  return parts.join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
}

export async function extractTextFromImage(
  file: File,
  onProgress?: (msg: Tesseract.LoggerMessage) => void
): Promise<string> {
  const worker = await Tesseract.createWorker('por+eng', 1, {
    logger: onProgress ?? (() => {}),
  })
  try {
    const { data } = await worker.recognize(file)
    return (data.text ?? '')
      .split('\n')
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join('\n')
      .trim()
  } finally {
    await worker.terminate()
  }
}

export async function extractTextFromFile(
  file: File,
  onOcrProgress?: (msg: Tesseract.LoggerMessage) => void
): Promise<{ source: 'pdf' | 'ocr'; text: string }> {
  if (isPdf(file)) {
    const text = await extractTextFromPdf(file)
    return { source: 'pdf', text }
  }
  if (isImage(file)) {
    const text = await extractTextFromImage(file, onOcrProgress)
    return { source: 'ocr', text }
  }
  throw new Error('Formato não suportado. Use PDF, PNG, JPG ou WebP.')
}
