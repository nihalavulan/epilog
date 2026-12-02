/**
 * Product pictures for the landing page, drawn in HTML with the real look of
 * Epilog (not screenshots), so they stay sharp and match the app.
 */
import { landingText as t } from '../../config/labels.ts'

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

/** A chat with any AI app: the person says "log my day", Epilog saves and summarises. */
export function ChatPicture() {
  return (
    <Frame title={t.chatTitle}>
      <div className="space-y-5 px-5 py-6 sm:px-8">
        <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#efeee9] px-4 py-3 text-[15px] leading-relaxed">
          {t.chatUser}
        </p>
        <div className="max-w-[92%] text-[15px] leading-relaxed">
          <p>{t.chatSaved}</p>
          <ul className="mt-3 space-y-2">
            {t.chatItems.map((item) => (
              <li key={item.what} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{item.what}</span>
                <span className="chip">{item.chapter}</span>
                {'shipped' in item && <span className="chip chip-shipped">Shipped</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-ink/70">{t.chatFollowUp}</p>
        </div>
      </div>
      <div className="mx-4 mb-4 rounded-xl border border-line px-4 py-3 text-sm text-ink/40">{t.chatReply}</div>
    </Frame>
  )
}

/** The log page: days with items in Chapters, beside a shipped Chapter and its Impact. */
export function LogPicture() {
  return (
    <Frame title={t.logTitle}>
      <div className="grid gap-6 px-5 py-6 sm:grid-cols-[1.4fr_1fr] sm:px-7">
        <div className="space-y-5">
          {t.logDays.map((day) => (
            <div key={day.day}>
              <p className="heading text-lg">{day.day}</p>
              <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
                {day.items.map((item) => (
                  <li key={item.what} className="px-4 py-3 text-sm leading-relaxed">
                    <p>{item.what}</p>
                    <span className={item.chapter ? 'chip mt-1.5' : 'chip chip-quiet mt-1.5'}>
                      {item.chapter ?? 'No Chapter'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="self-start rounded-xl bg-[#f3f2ee] p-4">
          <p className="heading text-lg">{t.storyChapter}</p>
          <span className="chip chip-shipped mt-2">{t.storyChapterStatus}</span>
          <div className="mt-4 rounded-lg bg-white p-3 text-sm leading-relaxed">
            <p>{t.storyImpact}</p>
            <p className="mt-1 text-xs text-ink/55">{t.storyImpactBasis}</p>
          </div>
        </div>
      </div>
    </Frame>
  )
}

/** Small cards shown inside the three colour panels. */
export function WordsCard() {
  return (
    <div className="rounded-2xl bg-white p-4 text-left text-sm leading-relaxed text-ink shadow-lg" aria-hidden="true">
      <p className="border-l-2 border-indigo-light pl-3 text-ink/80">{t.panelQuote}</p>
      <p className="mt-3 rounded-lg bg-[#f3f2ee] px-3 py-2">
        <span className="font-medium">Correction</span> {t.panelCorrection}
      </p>
    </div>
  )
}

export function QuestionsCard() {
  return (
    <div className="space-y-2 text-left text-sm leading-relaxed" aria-hidden="true">
      {t.panelQuestions.map((q) => (
        <p key={q} className="w-fit max-w-full rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-ink shadow-lg">
          {q}
        </p>
      ))}
    </div>
  )
}

export function CheckInCard() {
  return (
    <div className="rounded-2xl bg-white p-4 text-left text-sm leading-relaxed text-ink shadow-lg" aria-hidden="true">
      <p>{t.panelCheckIn}</p>
      <p className="ml-auto mt-3 w-fit max-w-[90%] rounded-2xl rounded-br-md bg-[#efeee9] px-3 py-2">{t.panelCheckInAnswer}</p>
    </div>
  )
}
