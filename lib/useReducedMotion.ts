'use client'
import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(QUERY)
  mql.addEventListener('change', onChange)
  return () => mql.removeEventListener('change', onChange)
}

const getSnapshot = () => window.matchMedia(QUERY).matches
// The server can't know the visitor's setting, so it renders the full-motion markup.
const getServerSnapshot = () => false

/**
 * Hydration-safe replacement for framer-motion's `useReducedMotion`. That one reads
 * `matchMedia` in its first client render, so with reduced motion on it disagrees with the
 * server HTML and React throws a hydration error (#418). This hook returns `false` during
 * hydration, switches to the real value right after, and follows later changes to the setting.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
