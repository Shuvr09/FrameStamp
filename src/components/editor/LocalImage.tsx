import { useEffect, useRef, useState } from 'react'
import { ImageOff } from 'lucide-react'

// Each mounted thumbnail owns its URL, including after a layout change.
export function LocalImage({ source }: { source: Blob }) {
  const ref = useRef<HTMLImageElement>(null)
  const [failed, setFailed] = useState<Blob | null>(null)
  useEffect(() => {
    const image = ref.current
    if (!image) return
    const url = URL.createObjectURL(source)
    image.src = url
    return () => {
      image.removeAttribute('src')
      URL.revokeObjectURL(url)
    }
  }, [source])

  return (
    <>
      <img
        ref={ref}
        alt=""
        hidden={failed === source}
        draggable={false}
        decoding="async"
        onError={() => setFailed(source)}
      />
      {failed === source && <ImageOff aria-label="Thumbnail unavailable" />}
    </>
  )
}
