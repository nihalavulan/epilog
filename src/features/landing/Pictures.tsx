/**
 * Product pictures for the landing page, drawn in HTML with Epilog's real look
 * (not screenshots), so they stay sharp, match the app, and can play out step
 * by step when they come on screen.
 */
import iconUrl from '../../../design/logo/kit/icon/epilog-icon-color.svg'
import { landingText as t } from '../../config/labels.ts'
import { useTyped } from './motion.ts'

function Frame({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`frame overflow-hidden text-left ${className}`} aria-hidden="true">
      <div className="frame-bar">
        <i />
        <i />
        <i />
        <span className="ml-2 text-xs text-ink/50">{title}</span>
      </div>
      {children}
    </div>
  )
}

const on = (shown: boolean) => (shown ? 'step is-in' : 'step')

/** "log my day" typed into a chat, then Epilog's summary appears line by line. */
export function ChatPicture({ active }: { active: boolean }) {
  const typed = useTyped(t.chatUser, active)
  const done = typed.length === t.chatUser.length
  return (
    <Frame title={t.chatTitle}>
      <div className="min-h-[340px] space-y-5 px-5 py-6 sm:px-8">
        <p className="ml-auto min-h-[3.2em] max-w-[85%] rounded-2xl rounded-br-md bg-[#efeee9] px-4 py-3 text-[15px] leading-relaxed">
          <span className={done ? '' : 'caret'}>{typed}</span>
        </p>
        <div className="max-w-[94%] text-[15px] leading-relaxed">
          <p className={on(done)}>{t.chatSaved}</p>
          <ul className="mt-3 space-y-2">
            {t.chatItems.map((item, i) => (
              <li
                key={item.what}
                className={`${on(done)} flex flex-wrap items-center gap-x-2 gap-y-1`}
                style={{ '--d': `${300 + i * 350}ms` } as React.CSSProperties}
              >
                <span>{item.what}</span>
                <span className="chip">{item.chapter}</span>
                {item.shipped && <span className="chip chip-shipped">Shipped</span>}
              </li>
            ))}
          </ul>
          <p className={`${on(done)} mt-3 text-ink/70`} style={{ '--d': '1500ms' } as React.CSSProperties}>
            {t.chatFollowUp}
          </p>
        </div>
      </div>
      <div className="mx-4 mb-4 rounded-xl border border-line px-4 py-3 text-sm text-ink/40">{t.chatReply}</div>
    </Frame>
  )
}

/** The log: days with items, and their Chapters gathering on the right. */
export function LogPicture({ active }: { active: boolean }) {
  return (
    <Frame title={t.logTitle}>
      <div className="grid gap-6 px-5 py-6 sm:grid-cols-[1.4fr_1fr] sm:px-7">
        <div className="space-y-5">
          {t.logDays.map((day, d) => (
            <div key={day.day}>
              <p className="heading text-lg">{day.day}</p>
              <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
                {day.items.map((item, i) => (
                  <li key={item.what} className="px-4 py-3 text-sm leading-relaxed">
                    <p>{item.what}</p>
                    <span
                      className={`${on(active)} ${item.chapter ? 'chip mt-1.5' : 'chip chip-quiet mt-1.5'}`}
                      style={{ '--d': `${200 + (d * 2 + i) * 220}ms` } as React.CSSProperties}
                    >
                      {item.chapter ?? 'No Chapter'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className={`${on(active)} self-start rounded-xl bg-[#f3f2ee] p-4`} style={{ '--d': '1200ms' } as React.CSSProperties}>
          <p className="heading text-lg">{t.storyChapter}</p>
          <p className="mt-1 text-sm text-ink/55">{t.storyChapterItems}</p>
          <span className="chip chip-shipped mt-3">{t.storyChapterStatus}</span>
        </div>
      </div>
    </Frame>
  )
}

/** The Impact check-in: the question, the answer, and the Impact it saves. */
export function CheckInPicture({ active }: { active: boolean }) {
  return (
    <Frame title={t.chatTitle}>
      <div className="min-h-[340px] space-y-4 px-5 py-6 text-[15px] leading-relaxed sm:px-8">
        <p className={`${on(active)} max-w-[85%]`}>{t.checkInAsk}</p>
        <p
          className={`${on(active)} ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#efeee9] px-4 py-3`}
          style={{ '--d': '700ms' } as React.CSSProperties}
        >
          {t.checkInAnswer}
        </p>
        <p className={on(active)} style={{ '--d': '1400ms' } as React.CSSProperties}>
          {t.checkInSaved}
        </p>
        <div
          className={`${on(active)} rounded-xl border border-line bg-[#f7f6f2] p-4`}
          style={{ '--d': '1800ms' } as React.CSSProperties}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="heading text-base">{t.storyChapter}</span>
            <span className="chip chip-shipped">Impact</span>
          </div>
          <p className="mt-2 text-sm">{t.storyImpact}</p>
          <p className="mt-1 text-xs text-ink/55">{t.storyImpactBasis}</p>
        </div>
      </div>
    </Frame>
  )
}

/** The Epilog mark in a white circle, for the "everywhere" section. */
export function MarkBadge() {
  return (
    <div className="grid h-28 w-28 place-items-center rounded-full bg-white shadow-[0_20px_50px_-15px_rgb(29_26_79/0.45)]">
      <img src={iconUrl} alt="" className="h-14 w-14" />
    </div>
  )
}

const c = t.cards

/** Small white cards inside the colour panels of the "under your control" section. */
export function MiniCard({ kind }: { kind: string }) {
  const card = 'rounded-2xl bg-white p-4 text-left text-sm leading-relaxed text-ink shadow-xl'
  const bubble = 'w-fit max-w-[90%] rounded-2xl bg-white px-4 py-2.5 text-ink shadow-xl'
  switch (kind) {
    case 'words':
      return (
        <div className={card}>
          <p className="border-l-2 border-indigo-light pl-3 text-ink/80">{c.quote}</p>
          <p className="mt-3 rounded-lg bg-[#f3f2ee] px-3 py-2">
            <span className="font-medium">Correction:</span> {c.correction}
          </p>
        </div>
      )
    case 'questions':
      return (
        <div className="space-y-2 text-left text-sm leading-relaxed">
          {c.questions.map((q) => (
            <p key={q} className={`${bubble} rounded-bl-md`}>
              {q}
            </p>
          ))}
        </div>
      )
    case 'checkin':
      return (
        <div className={card}>
          <p>{c.checkInAsk}</p>
          <p className="ml-auto mt-2 w-fit rounded-2xl rounded-br-md bg-[#efeee9] px-3 py-2">{c.checkInAnswer}</p>
          <p className="mt-2 text-ink/60">{c.checkInLater}</p>
        </div>
      )
    case 'chapter':
      return (
        <div className={card}>
          <p className="heading text-base">{t.storyChapter}</p>
          <ul className="mt-2 space-y-1.5 text-ink/75">
            {c.chapterItems.map((item) => (
              <li key={item} className="flex gap-2">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-light" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )
    case 'impact':
      return (
        <div className={card}>
          <span className="chip chip-shipped">{c.impactBasis}</span>
          <p className="mt-2">{t.storyImpact}</p>
          <p className="mt-1 text-xs text-ink/55">{t.storyChapter}</p>
        </div>
      )
    case 'recap':
      return (
        <div className="space-y-2 text-left text-sm leading-relaxed">
          <p className={`${bubble} ml-auto rounded-br-md`}>{c.recapAsk}</p>
          <div className={card}>
            <ul className="space-y-1">
              {c.recapLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </div>
      )
    case 'private':
      return (
        <div className={`${card} flex items-center justify-between gap-3`}>
          <div>
            <p className="text-ink/55">{c.privateLabel}</p>
            <p className="font-medium">{c.privateValue}</p>
          </div>
          <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
          </span>
        </div>
      )
    case 'allow':
      return (
        <div className={card}>
          <p className="heading text-base">{c.allowTitle}</p>
          <div className="mt-3 flex gap-2">
            <span className="btn btn-ink h-9 flex-1 text-sm">{c.allow}</span>
            <span className="btn btn-line h-9 flex-1 text-sm">{c.deny}</span>
          </div>
        </div>
      )
    case 'disconnect':
      return (
        <div className={`${card} flex items-center justify-between gap-3`}>
          <div>
            <p className="font-medium">{c.connected}</p>
            <p className="text-ink/55">{c.connectedOff}</p>
          </div>
          <span className="relative h-6 w-11 rounded-full bg-[#d9d7d0]">
            <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow" />
          </span>
        </div>
      )
    default:
      return null
  }
}
