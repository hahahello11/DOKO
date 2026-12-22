// One warning for unsaved admin edits, however the person leaves: another tab,
// a link, the Back button, Cancel, or closing the browser.
import { useEffect } from 'react'
import { setBlocker } from '../lib/nav'

let dirtyNow = false
export const mayLeave = () => {
  if (!dirtyNow) return true
  const leave = window.confirm('You have unsaved changes. Leave without saving?')
  if (leave) dirtyNow = false
  return leave
}

export function useUnsaved(dirty) {
  useEffect(() => {
    if (!dirty) return
    dirtyNow = true
    setBlocker(mayLeave)
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => {
      dirtyNow = false
      setBlocker(null)
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty])
}
