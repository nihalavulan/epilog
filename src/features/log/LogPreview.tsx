import { useState } from 'react'
import { logText } from '../../config/labels.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { LogView } from './LogView.tsx'
import { dateInZone } from './logRules.ts'
import { sampleFetcher } from './sampleLog.ts'

/** The log filled with 120 made-up days, for seeing the design. Dev and local builds only, at /preview/log. */
export default function LogPreview() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const [fetcher] = useState(() => sampleFetcher(dateInZone(new Date(), timeZone)))
  return (
    <div className="min-h-dvh">
      <header className="wash">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pt-5 sm:px-8">
          <Wordmark tone="white" className="h-8 w-auto sm:h-9" />
        </div>
        <div className="mx-auto max-w-6xl px-5 pt-14 pb-12 sm:px-8 sm:pt-20 sm:pb-16">
          <h1 className="display text-5xl sm:text-6xl">{logText.title}</h1>
          <p className="mt-3 text-white/75">{logText.subtitle(timeZone)}</p>
        </div>
      </header>
      <p className="bg-glow/60 px-5 py-2.5 text-center text-sm">{logText.sampleNote}</p>
      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        <LogView timeZone={timeZone} fetcher={fetcher} deleter={null} />
      </main>
    </div>
  )
}
