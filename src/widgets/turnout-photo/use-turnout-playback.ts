import { useCallback, useEffect, useState, type RefObject } from 'react'
import { turnoutPoints, type TurnoutPoint } from './turnout-photo-data'

const stepDelay = 3_000
const manualPause = 12_000

export type TurnoutSelection = {
  point: TurnoutPoint
  mode: 'auto' | 'manual'
  focusOnOpen?: boolean
}

export function useTurnoutPlayback(viewportRef: RefObject<HTMLDivElement | null>, showAll: boolean) {
  const [canPlay, setCanPlay] = useState(false)
  const [playback, setPlayback] = useState({
    lastAutoIndex: -1,
    selection: null as TurnoutSelection | null,
    resumeAt: 0,
  })

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    let inView = false
    const updateVisibility = () => setCanPlay(inView && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.2
      updateVisibility()
    }, { threshold: 0.2 })

    observer.observe(viewport)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [viewportRef])

  useEffect(() => {
    if (!canPlay || showAll) return

    const delay = playback.resumeAt ? Math.max(0, playback.resumeAt - Date.now()) : stepDelay
    const timer = window.setTimeout(() => {
      const now = Date.now()
      setPlayback((state) => {
        if (state.resumeAt > now) return state
        const index = (state.lastAutoIndex + 1) % turnoutPoints.length
        return { lastAutoIndex: index, selection: { point: turnoutPoints[index], mode: 'auto' }, resumeAt: 0 }
      })
    }, delay)
    return () => window.clearTimeout(timer)
  }, [canPlay, playback, showAll])

  function select(point: TurnoutPoint, focusOnOpen: boolean) {
    const resumeAt = Date.now() + manualPause
    setPlayback((state) => ({ ...state, selection: { point, mode: 'manual', focusOnOpen }, resumeAt }))
  }

  function pause() {
    const resumeAt = Date.now() + manualPause
    setPlayback((state) => ({ ...state, resumeAt }))
  }

  const clearSelection = useCallback(() => {
    setPlayback((state) => state.selection ? { ...state, selection: null } : state)
  }, [])

  const selection = showAll && playback.selection?.mode === 'auto' ? null : playback.selection
  return { selection, select, pause, clearSelection }
}
