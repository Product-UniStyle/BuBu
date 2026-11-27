import { useEffect, useState } from 'react'

// useState persisted in localStorage. Bad or blocked storage falls back to `initial`.
export function useStored<T>(key: string, initial: T, isValid: (v: unknown) => boolean) {
  const [value, setValue] = useState<T>(() => {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
      return isValid(v) ? (v as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // storage full or blocked: keep working in memory
    }
  }, [key, value])
  return [value, setValue] as const
}
