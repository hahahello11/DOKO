// Shrinks big photos before they are uploaded: a phone picture is often 12 MB and 4000 px wide,
// far more than any screen shows, and visitors would have to download all of it.
const MAX = 2400

/** Returns the size a photo should be saved at, or null if it is small enough already. */
export const targetSize = (w, h, max = MAX) => {
  const k = max / Math.max(w, h)
  return k < 1 ? [Math.round(w * k), Math.round(h * k)] : null
}

export async function shrink(file) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return file // not something the browser can read: the server explains what is wrong
  }
  const size = targetSize(bitmap.width, bitmap.height)
  if (!size && file.size < 600 * 1024) return file
  const [w, h] = size || [bitmap.width, bitmap.height]
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/webp', 0.84))
  return blob && (size || blob.size < file.size) ? blob : file
}
