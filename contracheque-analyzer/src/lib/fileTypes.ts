const IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'image/bmp',
])

export function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
}

export function isImage(file: File): boolean {
  return IMAGE_TYPES.has(file.type) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)
}
