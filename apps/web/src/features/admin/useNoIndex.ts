import { useEffect } from 'react'

const ROBOTS_CONTENT = 'noindex,nofollow,noarchive'

export function useNoIndex() {
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]')
    const created = !meta
    const previous = meta?.getAttribute('content') ?? null
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'robots')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', ROBOTS_CONTENT)

    return () => {
      if (!meta) return
      if (created) {
        meta.remove()
      } else if (previous === null) {
        meta.removeAttribute('content')
      } else {
        meta.setAttribute('content', previous)
      }
    }
  }, [])
}
