import { authText, landingText as t } from '../../config/labels.ts'
import { supabaseConfigured } from '../../lib/supabase.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { CheckInCard, ChatPicture, LogPicture, QuestionsCard, WordsCard } from '../landing/Pictures.tsx'
import { useAuth } from './authContext.ts'
import { GoogleButton } from './GoogleButton.tsx'

const panelWash = ['wash', 'wash wash-lilac', 'wash wash-plum']
const panelCards = [WordsCard, QuestionsCard, CheckInCard]

/** The landing page: what Epilog is, and the one way in (Google sign-in). */
export function SignInScreen() {
  const { error } = useAuth()

  return (
    <div className="min-h-dvh">
      {/* The hero: the dusk wash with the sign-in button in it. */}
      <header id="start" className="wash">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 pt-5 sm:px-8">
          <Wordmark tone="white" className="h-9 w-auto sm:h-10" />
        </nav>
        <div className="mx-auto flex max-w-4xl flex-col items-center px-5 pt-20 pb-28 text-center sm:pt-28 sm:pb-36">
          <h1 className="display text-[2.6rem] sm:text-6xl lg:text-7xl">{t.heroTitle}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80 sm:text-xl">{t.heroBody}</p>
          <div className="mt-10 flex w-[300px] max-w-full justify-center">
            {supabaseConfigured && <GoogleButton onDark />}
          </div>
          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-white px-3 py-2 text-sm text-red-700">
              {error}
            </p>
          )}
          <p className="mt-5 text-sm text-white/65">{t.testingNote}</p>
        </div>
      </header>

      <main>
        <section className="px-5 pt-24 pb-20 sm:pt-32">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="display text-4xl sm:text-6xl">{t.sayTitle}</h2>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink/70">{t.sayBody}</p>
          </div>
          <div className="halo mx-auto mt-14 max-w-2xl">
            <ChatPicture />
          </div>
        </section>

        <section className="px-5 pt-16 pb-24 sm:pb-32">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="display text-4xl sm:text-6xl">{t.storyTitle}</h2>
            <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink/70">{t.storyBody}</p>
          </div>
          <div className="halo halo-warm mx-auto mt-14 max-w-4xl">
            <LogPicture />
          </div>
        </section>

        <section className="grid md:grid-cols-3">
          {t.panels.map((panel, i) => {
            const Card = panelCards[i]
            return (
              <div key={panel.title} className={`${panelWash[i]} flex min-h-[460px] flex-col px-6 py-12 sm:px-10`}>
                <h3 className="heading text-center text-3xl">{panel.title}</h3>
                <p className="mx-auto mt-3 max-w-xs text-center leading-relaxed text-white/80">{panel.body}</p>
                <div className="mx-auto mt-auto w-full max-w-sm pt-10">
                  <Card />
                </div>
              </div>
            )
          })}
        </section>

        <section className="bg-black px-5 py-24 text-white sm:py-32">
          <div className="mx-auto max-w-5xl">
            <h2 className="display text-center text-4xl sm:text-6xl">{t.privateTitle}</h2>
            <ul className="mt-16 grid gap-10 sm:grid-cols-3 sm:gap-8">
              {t.privatePoints.map((point) => (
                <li key={point.title} className="border-t border-white/20 pt-5">
                  <p className="heading text-xl">{point.title}</p>
                  <p className="mt-2 leading-relaxed text-white/65">{point.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="wash wash-night px-5 py-24 text-center sm:py-32">
          <h2 className="display text-4xl sm:text-6xl">{t.endTitle}</h2>
          <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed text-white/75">{t.endBody}</p>
          <a href="#start" className="btn btn-white mt-9 h-11 px-6">
            {t.endButton}
          </a>
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
        <Wordmark className="h-7 w-auto" />
        <p className="text-sm text-ink/55">{t.footer}</p>
      </footer>
      {!supabaseConfigured && <p className="sr-only">{authText.configMissing}</p>}
    </div>
  )
}
