/**
 * The landing page: what Epilog is, told in motion as you scroll, with Google
 * sign-in in the hero. Motion lives only here, and stops for reduced motion.
 */
import { useEffect, useRef, useState } from 'react'
import { authText, landingText as t } from '../../config/labels.ts'
import { supabaseConfigured } from '../../lib/supabase.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { GoogleButton } from '../auth/GoogleButton.tsx'
import { useAuth } from '../auth/authContext.ts'
import { ChatPicture, CheckInPicture, LogPicture, MarkBadge, MiniCard } from './Pictures.tsx'
import { segment, useInView, useReducedMotion, useScrollProgress } from './motion.ts'

type Style = React.CSSProperties & Record<`--${string}`, string>

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

/** A bar that slides in once the hero has scrolled away. */
function StickyNav({ visible, dark }: { visible: boolean; dark: boolean }) {
  return (
    <nav
      aria-label="Main"
      className={`fixed inset-x-0 top-0 z-40 border-b backdrop-blur-md transition-[transform,background-color,border-color] duration-500 ${
        visible ? 'translate-y-0' : '-translate-y-full'
      } ${dark ? 'border-white/10 bg-black/70 text-white' : 'border-line/70 bg-mist/80 text-ink'}`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <div className="flex items-center gap-8">
          <button type="button" onClick={scrollToTop} aria-label="Back to top">
            <Wordmark tone={dark ? 'white' : 'color'} className="h-7 w-auto" />
          </button>
          <a href="#how" className="hidden text-[15px] opacity-65 hover:opacity-100 sm:inline">
            {t.navHow}
          </a>
          <a href="#privacy" className="hidden text-[15px] opacity-65 hover:opacity-100 sm:inline">
            {t.navPrivacy}
          </a>
        </div>
        <button type="button" onClick={scrollToTop} className={`btn h-10 ${dark ? 'btn-white' : 'btn-ink'}`}>
          {t.signIn}
        </button>
      </div>
    </nav>
  )
}

/** The hero: drifting dusk wash, a headline that rises in word by word, and sign-in. */
function Hero({ onLeave }: { onLeave: (gone: boolean) => void }) {
  const { error } = useAuth()
  const [ref, leave] = useScrollProgress<HTMLElement>('leave')
  useEffect(() => onLeave(leave > 0.85), [leave, onLeave])
  const words = t.heroTitle.split(' ')

  return (
    <header ref={ref} id="start" className="wash wash-drift flex min-h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 sm:px-8">
        <Wordmark tone="white" className="rise h-9 w-auto sm:h-10" />
      </div>
      <div
        className="mx-auto flex max-w-4xl flex-1 flex-col items-center justify-center px-5 pb-24 text-center"
        style={{ transform: `translateY(${leave * 90}px)`, opacity: 1 - leave * 1.3 }}
      >
        <h1 className="display text-[2.7rem] sm:text-6xl lg:text-[5.2rem]">
          {words.map((word, i) => (
            <span key={`${word}-${i}`} className="rise inline-block" style={{ '--d': `${150 + i * 70}ms` } as Style}>
              {word}
              {i < words.length - 1 && ' '}
            </span>
          ))}
        </h1>
        <p className="rise mt-6 max-w-xl text-lg leading-relaxed text-white/80 sm:text-xl" style={{ '--d': '800ms' } as Style}>
          {t.heroBody}
        </p>
        <div className="rise mt-10 flex w-[300px] max-w-full justify-center" style={{ '--d': '1000ms' } as Style}>
          {supabaseConfigured ? <GoogleButton onDark /> : <p className="text-sm text-white/75">{authText.configMissing}</p>}
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-white px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <p className="rise mt-5 text-sm text-white/65" style={{ '--d': '1150ms' } as Style}>
          {t.testingNote}
        </p>
      </div>
      <a href="#how" className="rise mx-auto mb-8 flex flex-col items-center gap-1 text-sm text-white/70" style={{ '--d': '1400ms' } as Style}>
        {t.scrollHint}
        <svg viewBox="0 0 24 24" className="nudge h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
          <path d="m6 4 6 6 6-6" opacity="0.5" />
        </svg>
      </a>
    </header>
  )
}

/**
 * How it works, pinned: the headline stays while you scroll, one verb lights
 * up at a time, and the picture below plays that step.
 */
function HowItWorks() {
  const [ref, progress] = useScrollProgress<HTMLElement>('pin')
  const step = Math.min(2, Math.floor(progress * 3))
  const pictures = [ChatPicture, LogPicture, CheckInPicture]

  return (
    <section ref={ref} id="how" className="relative h-[330vh]" aria-label={t.navHow}>
      <div className="sticky top-0 flex h-dvh flex-col items-center overflow-hidden px-5 pt-24 sm:pt-28">
        <h2 className="display max-w-4xl text-center text-[2.1rem] sm:text-5xl lg:text-6xl">
          {t.howBefore}{' '}
          {t.howWords.map((word, i) => (
            <span key={word}>
              <span className={step === i ? `verb-on verb-${i}` : step > i ? 'text-ink' : 'text-ink/30'}>{word}</span>{' '}
              <span className={step >= i ? 'text-ink' : 'text-ink/30'}>{t.howJoin[i]}</span>
              {i < t.howWords.length - 1 && ' '}
            </span>
          ))}
        </h2>
        <p key={step} className="rise mt-5 max-w-xl text-center text-base leading-relaxed text-ink/65 sm:text-lg">
          {t.howCaptions[step]}
        </p>

        <div className="relative mt-8 w-full max-w-3xl flex-1 [mask-image:linear-gradient(black_78%,transparent)] sm:mt-10">
          {pictures.map((Picture, i) => (
            <div
              key={i}
              className="halo absolute inset-x-0 top-0 transition-all duration-700 ease-out"
              style={{
                opacity: step === i ? 1 : 0,
                transform: `translateY(${(i - step) * 60}px) scale(${step === i ? 1 : 0.94})`,
                pointerEvents: step === i ? 'auto' : 'none',
              }}
            >
              <Picture active={step === i} />
            </div>
          ))}
        </div>

        <div className="absolute right-5 bottom-8 flex gap-1.5 sm:right-8" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-1 w-8 overflow-hidden rounded-full bg-ink/10">
              <span
                className="block h-full origin-left rounded-full bg-indigo"
                style={{ transform: `scaleX(${segment(progress, i / 3, (i + 1) / 3)})` }}
              />
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

/** Wall of Chapters: three rows drifting sideways, slightly curved. */
function ChapterWall() {
  const [ref, seen] = useInView<HTMLDivElement>(0.3, true)
  const rows = [t.wall.slice(0, 4), t.wall.slice(4, 8), t.wall.slice(8, 12)]
  return (
    <section className="overflow-hidden py-24 sm:py-32">
      <div ref={ref} className={`reveal mx-auto max-w-3xl px-5 text-center ${seen ? 'is-in' : ''}`}>
        <h2 className="display text-4xl sm:text-6xl">{t.wallTitle}</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink/65">{t.wallBody}</p>
      </div>
      <div className="wall mt-16 space-y-4" aria-hidden="true">
        {rows.map((row, r) => (
          <div
            key={r}
            className={`marquee flex w-max gap-4 ${r === 1 ? 'marquee-reverse' : ''}`}
            style={{ '--dur': `${70 + r * 12}s` } as Style}
          >
            {[...row, ...row, ...row, ...row].map((tile, i) => (
              <div key={`${tile.chapter}-${i}`} className={`wash ${tile.tone} flex h-[176px] w-[250px] shrink-0 flex-col rounded-2xl p-4 sm:w-[280px]`}>
                <p className="heading text-lg">{tile.chapter}</p>
                <div className="mt-auto rounded-xl bg-white/95 p-3 text-sm text-ink shadow-lg">
                  <span className={tile.line.startsWith('Shipped') ? 'chip chip-shipped' : 'chip'}>{tile.line}</span>
                  <p className="mt-2 leading-snug">{tile.detail}</p>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  )
}

/** Wherever you talk to your AI: the Epilog mark with rays, and places floating round it. */
function Everywhere() {
  const [ref, progress] = useScrollProgress<HTMLElement>('through')
  const grow = segment(progress, 0.1, 0.55)
  const places = t.everywherePlaces
  // Positions around the centre, as percentages of the stage.
  const spots = [
    [14, 22],
    [80, 16],
    [8, 66],
    [86, 62],
    [30, 88],
    [68, 90],
  ]
  return (
    <section ref={ref} className="glow-field relative overflow-hidden py-24 sm:py-32">
      <div className="relative z-10 mx-auto max-w-3xl px-5 text-center" style={{ opacity: 0.3 + grow * 0.7, transform: `translateY(${(1 - grow) * 30}px)` }}>
        <h2 className="display text-4xl sm:text-6xl">{t.everywhereTitle}</h2>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-ink/65">{t.everywhereBody}</p>
      </div>
      <div className="relative mx-auto mt-6 h-[440px] max-w-5xl sm:h-[520px]">
        <div
          className="absolute top-1/2 left-1/2 h-[1100px] w-[1100px]"
          style={{ transform: `translate(-50%, -50%) scale(${0.55 + grow * 0.6})` }}
          aria-hidden="true"
        >
          <div className="rays spin-slow h-full w-full rounded-full" />
        </div>
        <div className="absolute top-1/2 left-1/2" style={{ transform: `translate(-50%, -50%) scale(${0.8 + grow * 0.2})` }}>
          <MarkBadge />
        </div>
        {places.map((place, i) => (
          <div
            key={place}
            className="absolute"
            style={{
              // Keep chips inside narrow screens: their centre stays at least 72px from each edge.
              left: `clamp(72px, ${spots[i][0]}%, calc(100% - 72px))`,
              top: `${spots[i][1]}%`,
              transform: `translate(-50%, -50%) translate(${(50 - spots[i][0]) * (1 - grow) * 4}px, ${(50 - spots[i][1]) * (1 - grow) * 4}px)`,
              opacity: grow,
            }}
          >
            <span
              className="bob block rounded-full border border-white bg-white/85 px-4 py-2 text-sm font-medium whitespace-nowrap shadow-lg backdrop-blur"
              style={{ '--d': `${i * -900}ms`, '--t': `${5 + (i % 3)}s` } as Style}
            >
              {place}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}

/** "Your log, under your control": letters assemble as you scroll in. */
function ControlHeadline() {
  const [ref, progress] = useScrollProgress<HTMLDivElement>('pin')
  const reduced = useReducedMotion()
  const letters = [...t.controlTitle]
  return (
    <div ref={ref} className="relative h-[170vh]">
      <div className="sticky top-0 flex h-dvh items-center justify-center px-5">
        <h2 className="display text-center text-[2.6rem] sm:text-7xl" aria-label={t.controlTitle}>
          {letters.map((letter, i) => {
            const local = reduced ? 1 : segment(progress, (i / letters.length) * 0.55, (i / letters.length) * 0.55 + 0.35)
            const away = 1 - local
            return (
              <span
                key={i}
                aria-hidden="true"
                className="inline-block"
                style={{
                  opacity: local,
                  transform: `translateY(${away * 70}px) rotate(${away * (i % 2 ? 14 : -14)}deg)`,
                  filter: `blur(${away * 6}px)`,
                }}
              >
                {letter === ' ' ? ' ' : letter}
              </span>
            )
          })}
        </h2>
      </div>
    </div>
  )
}

/** Three tabs over colour panels; they move on by themselves while on screen. */
function ControlTabs() {
  const [ref, inView] = useInView<HTMLDivElement>(0.35)
  const reduced = useReducedMotion()
  const [tab, setTab] = useState(0)
  // On phones the panels stack, so moving on by itself would change what someone is reading.
  const [wide, setWide] = useState(() => matchMedia('(min-width: 768px)').matches)
  useEffect(() => {
    const media = matchMedia('(min-width: 768px)')
    const update = () => setWide(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const auto = inView && !reduced && wide
  const cycle = 7000

  useEffect(() => {
    if (!auto) return
    const timer = setTimeout(() => setTab((current) => (current + 1) % t.controlTabs.length), cycle)
    return () => clearTimeout(timer)
  }, [auto, tab])

  const group = t.controlTabs[tab]
  return (
    <div ref={ref} className="pb-0">
      <div className="mx-auto grid max-w-3xl grid-cols-3 gap-3 px-5 sm:gap-6" role="tablist" aria-label={t.controlTitle}>
        {t.controlTabs.map((item, i) => (
          <button
            key={item.tab}
            type="button"
            role="tab"
            aria-selected={tab === i}
            onClick={() => setTab(i)}
            className={`text-left text-[15px] transition-colors sm:text-lg ${tab === i ? 'text-white' : 'text-white/45 hover:text-white/75'}`}
          >
            {item.tab}
            <span className="mt-2 block h-[3px] overflow-hidden rounded-full bg-white/15">
              <span
                key={`${tab}-${auto}`}
                className="block h-full origin-left bg-white"
                style={
                  tab === i
                    ? auto
                      ? { animation: `fill ${cycle}ms linear both` }
                      : { transform: 'scaleX(1)' }
                    : tab > i
                      ? { transform: 'scaleX(1)' }
                      : { transform: 'scaleX(0)' }
                }
              />
            </span>
          </button>
        ))}
      </div>

      <div key={tab} className="mt-14 grid md:grid-cols-3" role="tabpanel">
        {group.panels.map((panel, i) => (
          <div
            key={panel.title}
            className={`wash ${panel.tone} wash-drift rise flex min-h-[440px] flex-col px-6 py-12 sm:min-h-[520px] sm:px-10`}
            style={{ '--d': `${i * 120}ms` } as Style}
          >
            <h3 className="heading text-center text-3xl">{panel.title}</h3>
            <p className="mx-auto mt-3 max-w-xs text-center leading-relaxed text-white/80">{panel.body}</p>
            <div className="mx-auto mt-auto w-full max-w-sm pt-10">
              <MiniCard kind={panel.card} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Closing() {
  const [ref, seen] = useInView<HTMLDivElement>(0.4, true)
  return (
    <section className="wash wash-night wash-drift px-5 py-28 text-center sm:py-40">
      <div ref={ref} className={`reveal ${seen ? 'is-in' : ''}`}>
        <h2 className="display text-4xl sm:text-7xl">{t.endTitle}</h2>
        <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed text-white/75">{t.endBody}</p>
        <button type="button" onClick={scrollToTop} className="btn btn-white mt-10 h-12 px-7 text-base">
          {t.endButton}
        </button>
      </div>
    </section>
  )
}

/** True while a dark section sits under the top bar, so the bar can turn dark too. */
function useDarkUnderNav(): [React.RefObject<HTMLElement | null>, boolean] {
  const ref = useRef<HTMLElement>(null)
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setDark(entry.isIntersecting), {
      rootMargin: '0px 0px -94% 0px',
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  return [ref, dark]
}

export function LandingPage() {
  const [navVisible, setNavVisible] = useState(false)
  const [darkRef, dark] = useDarkUnderNav()
  return (
    <div className="min-h-dvh">
      <StickyNav visible={navVisible} dark={dark} />
      <Hero onLeave={setNavVisible} />
      <main>
        <HowItWorks />
        <ChapterWall />
        <Everywhere />
        {/* Both dark sections sit under one ref, so the top bar stays dark across them. */}
        <div ref={darkRef as React.RefObject<HTMLDivElement | null>}>
          <section id="privacy" className="bg-black text-white">
            <ControlHeadline />
            <ControlTabs />
          </section>
          <Closing />
        </div>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 py-10 sm:flex-row sm:items-center sm:px-8">
        <Wordmark className="h-7 w-auto" />
        <p className="text-sm text-ink/55">{t.footer}</p>
      </footer>
    </div>
  )
}
