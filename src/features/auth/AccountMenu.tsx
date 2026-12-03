import { useEffect, useRef, useState } from 'react'
import { authText } from '../../config/labels.ts'
import { useAuth, type SignedInUser } from './authContext.ts'
import { initialsFor } from './authRules.ts'

/** The signed-in person's avatar. Tapping it opens a small menu with their account and Sign out. */
export function AccountMenu({ user }: { user: SignedInUser }) {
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
          className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-line bg-white p-2 text-ink shadow-lg"
        >
          <div className="px-3 py-2">
            {user.name && <p className="truncate text-sm font-medium">{user.name}</p>}
            <p className="truncate text-sm text-ink/60">{user.email}</p>
          </div>
          <div className="my-1 border-t border-line" />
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
