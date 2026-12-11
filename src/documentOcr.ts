import { createWorker } from 'tesseract.js'

let ready: ReturnType<typeof createWorker> | undefined

// Terminating this worker also stops its OCR worker, even during initialization.
self.onmessage = async ({ data }: MessageEvent<{ image: Blob; assets: string }>) => {
  const { image, assets } = data
  try {
    ready ??= createWorker('eng', 1, {
      workerPath: assets + 'worker.min.js', corePath: assets, langPath: assets,
      workerBlobURL: false, cacheMethod: 'none', errorHandler: () => self.postMessage({ error: true }),
    })
    const worker = await ready
    const result = await worker.recognize(image)
    self.postMessage({ text: result.data.text })
  } catch {
    self.postMessage({ error: true })
  }
}
