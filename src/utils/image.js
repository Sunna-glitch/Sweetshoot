// Reduce una imagen subida antes de guardarla, para que cargue rápido.
// Devuelve el archivo listo para subir (blob) y una vista previa local.
export async function prepareImage(file, maxSize = 1200, quality = 0.82) {
  if (!file.type.startsWith('image/')) {
    throw new Error('El archivo no es una imagen.')
  }

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const width = Math.round(bitmap.width * scale)
  const height = Math.round(bitmap.height * scale)

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob(
      (result) => (result ? resolve(result) : reject(new Error('No se pudo procesar la imagen.'))),
      'image/jpeg',
      quality,
    ),
  )

  return { blob, preview: URL.createObjectURL(blob) }
}

// Una imagen pendiente de subir es { blob, preview }; una ya guardada es un texto (URL).
export function imageSrc(value) {
  return typeof value === 'string' ? value : value?.preview ?? null
}
