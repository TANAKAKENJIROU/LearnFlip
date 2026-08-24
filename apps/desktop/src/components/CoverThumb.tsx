import { useEffect, useState } from 'react'

export default function CoverThumb({ path }: { path: string | null }) {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    if (!path) {
      setSrc(null)
      return
    }
    let cancelled = false
    void window.learnflip.media.toDataUrl(path).then((url) => {
      if (!cancelled) setSrc(url)
    })
    return () => {
      cancelled = true
    }
  }, [path])

  if (!src) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
        LF
      </div>
    )
  }

  return <img src={src} alt="" className="w-full h-full object-cover" />
}
