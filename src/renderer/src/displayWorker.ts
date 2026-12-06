// Scales and encodes a display copy off the main thread: on it, encoding one large map froze the editor for 250 ms and more.
self.onmessage = async (e: MessageEvent<{ url: string; width: number; height: number }>) => {
  try {
    const { url, width, height } = e.data
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Bild konnte nicht geladen werden (${res.status})`)
    const bitmap = await createImageBitmap(await res.blob(), { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' })
    const canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas nicht verfügbar')
    ctx.drawImage(bitmap, 0, 0)
    bitmap.close()
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.9 })).arrayBuffer())
    self.postMessage({ bytes }, { transfer: [bytes.buffer] })
  } catch (err) {
    self.postMessage({ error: err instanceof Error ? err.message : String(err) })
  }
}
