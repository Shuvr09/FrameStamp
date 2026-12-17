// Both browser paths apply the source orientation. The caller owns release().
export async function decodeImage(file: File) {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file)
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    }
  }

  const image = new Image()
  const url = URL.createObjectURL(file)
  const release = () => {
    image.removeAttribute('src')
    URL.revokeObjectURL(url)
  }
  try {
    image.src = url
    await image.decode()
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release,
    }
  } catch (error) {
    release()
    throw error
  }
}
