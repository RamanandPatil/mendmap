import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { viteStaticCopy } from 'vite-plugin-static-copy'

// https://vite.dev/config/
export default defineConfig({
  publicDir: false,
  plugins: [
    react(),
    viteStaticCopy({ targets: [
      { src: 'node_modules/pdfjs-dist/{cmaps,standard_fonts,wasm,iccs,LICENSE}', dest: 'document-assets/pdf', rename: { stripBase: 2 } },
      {
        src: [
          'node_modules/tesseract.js/dist/worker.min.js', 'node_modules/tesseract.js-core/*lstm.wasm.js',
          'node_modules/tesseract.js-core/LICENSE', 'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
        ],
        dest: 'document-assets/ocr', rename: { stripBase: true },
      },
    ] }),
  ],
  test: { setupFiles: ['./src/testSetup.ts'] },
})
