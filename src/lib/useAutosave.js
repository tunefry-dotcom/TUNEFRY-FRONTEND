import { useEffect, useRef, useState } from 'react'
import { clearDraft, readDraft, restorableDraft, writeDraft } from './blogDraft.js'

// Saves { title, body } one second after the last change. While an earlier draft
// is waiting for "Restore / Discard", saving pauses so it is not overwritten.
export default function useAutosave({ key, title = '', body = '', baseUpdatedAt = null }) {
  const initial = useRef({ title, body })
  const [pending, setPending] = useState(() => (
    key ? restorableDraft(readDraft(key), { title, body, baseUpdatedAt }) : null
  ))
  const [savedAt, setSavedAt] = useState(null)

  useEffect(() => {
    if (!key || pending) return undefined
    // Back to the starting text (or a form reset after publishing): nothing to keep.
    if (title === initial.current.title && body === initial.current.body) {
      clearDraft(key)
      setSavedAt(null)
      return undefined
    }
    const timer = setTimeout(() => {
      const now = Date.now()
      if (writeDraft(key, { title, body, baseUpdatedAt, savedAt: now })) setSavedAt(now)
    }, 1000)
    return () => clearTimeout(timer)
  }, [key, title, body, baseUpdatedAt, pending])

  const discard = () => { clearDraft(key); setPending(null) }
  return { pending, savedAt, discard, dismiss: () => setPending(null) }
}
