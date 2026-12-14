import { reviewDocumentText, type Suggestion } from './documentSuggestions'
import { DocumentReadError } from './documentError'

const maxBytes = 8 * 1024 * 1024
const maxPixels = 24_000_000
const maxSide = 2000
const maxPages = 3
const assets = new URL(import.meta.env.BASE_URL + 'document-assets/', location.href).href

function imageDimensions(data: Uint8Array): [number, number] | undefined {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  if (data.length >= 24 && view.getUint32(0) === 0x89504e47 && view.getUint32(4) === 0x0d0a1a0a) {
    if (view.getUint32(12) === 0x49484452) return [view.getUint32(16), view.getUint32(20)]
    return
  }
  if (data[0] !== 0xff || data[1] !== 0xd8) return
  for (let offset = 2; offset + 4 <= data.length && data[offset] === 0xff;) {
    const marker = data[offset + 1]
    if (marker === 0xff) { offset++; continue }
    if (marker === 0xda || marker === 0xd9) return
    const length = view.getUint16(offset + 2)
    if (length < 2 || offset + 2 + length > data.length) return
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker) && length >= 7) {
      return [view.getUint16(offset + 7), view.getUint16(offset + 5)]
    }
    offset += length + 2
  }
}

function canvasFor(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width))
  canvas.height = Math.max(1, Math.ceil(height))
  return canvas
}

function asImage(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => {
    canvas.width = canvas.height = 0
    if (blob) resolve(blob)
    else reject(new DocumentReadError('Could not read this image.'))
  }, 'image/png'))
}

async function readImage(file: File, size: [number, number], signal: AbortSignal) {
  const [width, height] = size
  if (!width || !height || width * height > maxPixels || Math.max(width, height) > 12000) {
    throw new DocumentReadError('Choose an image of up to 24 megapixels and 12,000 pixels per side.')
  }
  const bitmap = await createImageBitmap(file)
  try {
    signal.throwIfAborted()
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
    const canvas = canvasFor(bitmap.width * scale, bitmap.height * scale)
    const context = canvas.getContext('2d')!
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return asImage(canvas)
  } finally {
    bitmap.close()
  }
}

async function readPdf(bytes: Uint8Array, signal: AbortSignal, scan: (image: Blob) => Promise<string>) {
  const pdf = await import('pdfjs-dist')
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  signal.throwIfAborted()
  pdf.GlobalWorkerOptions.workerSrc = workerUrl
  const root = assets + 'pdf/'
  const task = pdf.getDocument({
    data: bytes, cMapUrl: root + 'cmaps/', standardFontDataUrl: root + 'standard_fonts/',
    wasmUrl: root + 'wasm/', iccUrl: root + 'iccs/',
    maxImageSize: maxPixels, canvasMaxAreaInBytes: 32_000_000, enableXfa: false,
  })
  const destroy = () => { void task.destroy().catch(() => {}) }
  signal.addEventListener('abort', destroy, { once: true })
  try {
    const doc = await task.promise
    const pages = Math.min(doc.numPages, maxPages)
    const text: string[] = []
    const skipped: number[] = []
    for (let n = 1; n <= pages; n++) {
      signal.throwIfAborted()
      try {
        const page = await doc.getPage(n)
        const content = await page.getTextContent()
        let previousY: number | undefined
        const embedded = content.items.flatMap(item => {
          if (!('str' in item)) return []
          const y = item.transform[5]
          const lineBreak = previousY !== undefined && Math.abs(y - previousY) > 2 ? '\n' : ''
          previousY = item.hasEOL ? undefined : y
          return lineBreak + item.str + (item.hasEOL ? '\n' : ' ')
        }).join('')
        const review = reviewDocumentText(embedded)
        // OCR could turn a known conflict into a single misleading suggestion.
        if (review.suggestions.length || review.notes) {
          text.push(embedded)
          continue
        }
        const base = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: Math.min(3, maxSide / Math.max(base.width, base.height)) })
        const canvas = canvasFor(viewport.width, viewport.height)
        const render = page.render({ canvas, viewport, annotationMode: pdf.AnnotationMode.DISABLE })
        const cancel = () => render.cancel()
        signal.addEventListener('abort', cancel, { once: true })
        try {
          await render.promise
          text.push(await scan(await asImage(canvas)))
        } finally {
          signal.removeEventListener('abort', cancel)
          canvas.width = canvas.height = 0
        }
      } catch {
        signal.throwIfAborted()
        skipped.push(n)
      }
    }
    const notes = [
      doc.numPages > pages ? `Read the first ${pages} of ${doc.numPages} pages.` : '',
      skipped.length ? 'Could not read pages ' + skipped.join(', ') + '.' : '',
    ].filter(Boolean).join(' ')
    return { text: text.join('\n\n'), notes }
  } catch (cause) {
    signal.throwIfAborted()
    if (cause instanceof Error && cause.name === 'PasswordException') {
      throw new DocumentReadError('This PDF is password protected. Choose an unlocked copy or enter details manually.')
    }
    throw new DocumentReadError('Could not read this PDF. Choose another copy or enter details manually.')
  } finally {
    signal.removeEventListener('abort', destroy)
    await task.destroy().catch(() => {})
  }
}

export async function readDocument(file: File, signal: AbortSignal): Promise<{ suggestions: Suggestion[]; notes: string }> {
  if (file.size > maxBytes) throw new DocumentReadError('Choose a document of 8 MiB or less.')
  const bytes = new Uint8Array(await file.arrayBuffer())
  signal.throwIfAborted()
  let worker: Worker | undefined
  async function scan(image: Blob) {
    const { default: OcrWorker } = await import('./documentOcr?worker')
    signal.throwIfAborted()
    worker ??= new OcrWorker()
    const engine = worker
    return new Promise<string>((resolve, reject) => {
      const abort = () => reject(signal.reason)
      const fail = () => {
        signal.removeEventListener('abort', abort)
        engine.terminate()
        worker = undefined
        reject(new DocumentReadError('Could not read the scan. Enter details manually or try a clearer copy.'))
      }
      signal.addEventListener('abort', abort, { once: true })
      engine.onerror = fail
      engine.onmessage = ({ data }: MessageEvent<{ text?: string }>) => {
        if (data.text === undefined) return fail()
        signal.removeEventListener('abort', abort)
        resolve(data.text)
      }
      engine.postMessage({ image, assets: assets + 'ocr/' })
    })
  }
  try {
    if (new TextDecoder().decode(bytes.subarray(0, 5)) === '%PDF-') {
      const { text, notes } = await readPdf(bytes, signal, scan)
      return reviewDocumentText(text, notes)
    }
    const size = imageDimensions(bytes)
    if (size) {
      const image = await readImage(file, size, signal)
      return reviewDocumentText(await scan(image))
    }
    throw new DocumentReadError('Choose a readable PDF, JPEG or PNG file, or enter details manually.')
  } finally {
    worker?.terminate()
  }
}
