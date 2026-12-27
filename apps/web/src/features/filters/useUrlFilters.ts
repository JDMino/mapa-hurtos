import { useCallback, useEffect, useRef, useState } from 'react'
import { buildViewStateSearch, parseViewState, type ViewState } from './urlFilters.ts'

/** Mantiene el estado de filtros y vista sincronizado con la URL (sin router). */
export function useUrlFilters() {
  const [viewState, setViewState] = useState<ViewState>(() =>
    parseViewState(window.location.search),
  )
  const isFirstRender = useRef(true)
  const isPopState = useRef(false)

  useEffect(() => {
    const handlePopState = () => {
      isPopState.current = true
      setViewState(parseViewState(window.location.search))
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  useEffect(() => {
    if (isPopState.current) {
      isPopState.current = false
      return
    }
    const search = buildViewStateSearch(viewState)
    if (window.location.search === search) return

    const url = `${window.location.pathname}${search}${window.location.hash}`
    if (isFirstRender.current) {
      isFirstRender.current = false
      window.history.replaceState(null, '', url)
    } else {
      window.history.pushState(null, '', url)
    }
  }, [viewState])

  const updateViewState = useCallback(
    (patch: Partial<ViewState> | ((prev: ViewState) => Partial<ViewState>)) => {
      setViewState((prev) => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) }))
    },
    [],
  )

  return { viewState, updateViewState }
}
