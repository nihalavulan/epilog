import { useEffect, useRef, useState } from 'react'
import { authText, momentumText } from '../../config/labels.ts'
import type { UiChoice } from '../momentum/uiRules.ts'
import { useAuth, type SignedInUser } from './authContext.ts'
import { initialsFor } from './authRules.ts'

/**
 * The signed-in person's avatar. Tapping it opens a small menu with their
 * account, the switch to the new look, and Sign out.
 */
export function AccountMenu({
  user,
  ui,
  onUiChange,
}: {
  user: SignedInUser
  ui?: UiChoice
  onUiChange?: (next: UiChoice) => void
}) {
  const { signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [pictureFailed, setPictureFailed] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function leave() {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
  }

  const showPicture = user.avatarUrl && !pictureFailed

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={authText.accountMenu}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-white/20 text-sm font-medium text-white ring-2 ring-white/60 transition hover:ring-white focus-visible:ring-white focus-visible:outline-none"
      >
        {showPicture ? (
          <img
            src={user.avatarUrl!}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            onError={() => setPictureFailed(true)}
          />
        ) : (
          initialsFor(user.name, user.email)
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 z-20 mt-2 w-72 rounded-xl [text-shadow:none] border border-line bg-white p-2 text-ink shadow-lg"
        >
          <div className="px-3 py-2">
            {user.name && <p className="truncate text-sm font-medium">{user.name}</p>}
            <p className="truncate text-sm text-ink/60">{user.email}</p>
          </div>
          <div className="my-1 border-t border-line" />
          {ui && onUiChange && (
            <>
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={ui === 'momentum'}
                onClick={() => onUiChange(ui === 'momentum' ? 'classic' : 'momentum')}
                className="flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left hover:bg-mist"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{momentumText.toggle}</span>
                  <span className="block text-[12.5px] leading-snug text-ink/55">{momentumText.toggleHint}</span>
                </span>
                <span
                  aria-hidden
                  className={`mt-0.5 flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${ui === 'momentum' ? 'bg-indigo' : 'bg-line'}`}
                >
                  <span className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${ui === 'momentum' ? 'translate-x-4' : ''}`} />
                </span>
              </button>
              <div className="my-1 border-t border-line" />
            </>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={leave}
            disabled={signingOut}
            className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-mist disabled:opacity-60"
          >
            {signingOut ? authText.signingOut : authText.signOut}
          </button>
        </div>
      )}
    </div>
  )
}
