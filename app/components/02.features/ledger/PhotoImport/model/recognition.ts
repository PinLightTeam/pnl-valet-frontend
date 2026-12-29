import { check } from '../../../../00.shared/lib'
import { bestReading } from './quality'

export async function imageHash(file: File) {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())

  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function imageCanvas(file: File) {
  const url = URL.createObjectURL(file)
  const image = new Image()

  try {
    image.src = url
    await image.decode()
    check(image.naturalWidth && image.naturalHeight, 'Не удалось открыть фото')
    const scale = Math.min(1, 3200 / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    check(context, 'Не удалось обработать изображение')
    context.fillStyle = '#fff'
    context.fillRect(
      0,
      0,
      canvas.width,
      canvas.height,
    )
    context.drawImage(
      image,
      0,
      0,
      canvas.width,
      canvas.height,
    )

    return canvas
  }
  finally {
    URL.revokeObjectURL(url)
  }
}

export async function createRecognizer(progress: (value: number, status: string) => void) {
  const { createWorker, OEM, PSM } = await import('tesseract.js')
  const path = new URL('/ocr/v7/', location.origin).href
  const failure = Promise.withResolvers<never>()
  const initialization = createWorker(
    ['rus', 'eng'],
    OEM.LSTM_ONLY,
    {
      workerPath: `${path}worker.min.js`,
      corePath: path,
      langPath: path.slice(0, -1),
      workerBlobURL: false,
      errorHandler: failure.reject,
      logger: ({ progress: value, status }) => progress(value, status),
    },
  )

  const worker = await Promise.race([initialization, failure.promise])

  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK, preserve_interword_spaces: '1' })

    return worker
  }
  catch (error) {
    await worker.terminate()
    throw error
  }
}

function enhancedCanvas(source: HTMLCanvasElement) {
  const scale = Math.min(
    2,
    Math.max(1, 900 / source.width),
    3200 / Math.max(source.width, source.height),
  )
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(source.width * scale)
  canvas.height = Math.round(source.height * scale)
  const context = canvas.getContext('2d')
  check(context, 'Не удалось обработать изображение')
  context.drawImage(
    source,
    0,
    0,
    canvas.width,
    canvas.height,
  )
  const pixels = context.getImageData(
    0,
    0,
    canvas.width,
    canvas.height,
  )
  const data = pixels.data

  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i]! * 0.2126 + data[i + 1]! * 0.7152 + data[i + 2]! * 0.0722
    const value = (gray - 128) * 1.1 + 128
    data[i] = value
    data[i + 1] = value
    data[i + 2] = value
  }

  context.putImageData(
    pixels,
    0,
    0,
  )

  return canvas
}

export async function recognizeFile(
  worker: Awaited<ReturnType<typeof createRecognizer>>,
  file: File,
  active: () => boolean,
  retry: () => void,
) {
  const canvas = await imageCanvas(file)

  if (!active())
    return

  const result = await worker.recognize(canvas)

  if (!active())
    return

  return bestReading(result.data, async () => {
    retry()

    return (await worker.recognize(enhancedCanvas(canvas))).data
  })
}
