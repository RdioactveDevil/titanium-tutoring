export type ReportFile = { name: string; type: string; data: string; preview?: string }

// Uploads are sent as text, which adds a third, and the host refuses requests over 4.5 MB.
const MAX_BYTES = 3 * 1024 * 1024
const MAX_SIDE = 2200

const asDataUrl = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result as string)
  reader.onerror = () => reject(reader.error)
  reader.readAsDataURL(blob)
})

/** Gets a report ready to send. Photos are shrunk in the browser. Throws an Error with a message for the parent. */
export async function readReport(file: File): Promise<ReportFile> {
  if (file.type === 'application/pdf') {
    if (file.size > MAX_BYTES) throw new Error('That PDF is over 3 MB. Try photos of the main pages, or paste the comments.')
    return { name: file.name, type: file.type, data: (await asDataUrl(file)).split(',')[1] }
  }
  if (!file.type.startsWith('image/')) throw new Error('Please choose a PDF or a photo.')
  let picture: ImageBitmap
  try {
    picture = await createImageBitmap(file)
  } catch {
    throw new Error('This browser can’t open that photo. Try a screenshot, a JPG or a PDF.')
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  const preview = canvas.toDataURL('image/jpeg', 0.85)
  return { name: file.name, type: 'image/jpeg', data: preview.split(',')[1], preview }
}
