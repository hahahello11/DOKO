// All photography: Unsplash (credited in the footer). `auto=format` serves WebP/AVIF.
// An image is an Unsplash photo id, an uploaded file (/uploads/...) or a full https URL.
const isUnsplashId = (id) => typeof id === 'string' && /^[\w-]{6,80}$/.test(id)

export const img = (id, w = 1600, h) => {
  if (!id) return ''
  if (!isUnsplashId(id)) return id
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=72`
}

export const srcSet = (id, widths = [640, 1080, 1600, 2200]) =>
  isUnsplashId(id) ? widths.map((w) => `${img(id, w)} ${w}w`).join(', ') : undefined
