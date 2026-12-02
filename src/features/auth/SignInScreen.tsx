import { brand } from '../../config/brand.ts'
import { authText } from '../../config/labels.ts'
import { supabaseConfigured } from '../../lib/supabase.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { useAuth } from './authContext.ts'
import { GoogleButton } from './GoogleButton.tsx'

export function SignInScreen() {
  const { error } = useAuth()

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-16">
      <Wordmark className="h-10 w-auto self-start" />
      <h1 className="mt-10 font-serif text-3xl leading-tight">{brand.tagline}</h1>
      <p className="mt-4 text-base leading-relaxed text-ink/75">{authText.intro}</p>

      <div className="mt-10">{supabaseConfigured && <GoogleButton />}</div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-700">
          {error}
        </p>
      )}
      <p className="mt-6 font-mono text-xs text-ink/60">{authText.testingNote}</p>
    </main>
  )
}
