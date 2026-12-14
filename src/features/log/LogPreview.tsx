import { useState } from 'react'
import { logText, momentumText } from '../../config/labels.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { MomentumScreen } from '../momentum/MomentumScreen.tsx'
import { useUiChoice } from '../momentum/useUiChoice.ts'
import { LogView } from './LogView.tsx'
import { dateInZone } from './logRules.ts'
import { sampleFetcher } from './sampleLog.ts'

/**
 * The log filled with 120 made-up days, for seeing the design. Dev and local
 * builds only, at /preview/log. Shows whichever look this browser picked.
 */
export default function LogPreview() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const [fetcher] = useState(() => sampleFetcher(dateInZone(new Date(), timeZone)))
  const [ui, setUi] = useUiChoice()
  const switchLook = (tone: 'white' | 'line') => (
    <button
      type="button"
      onClick={() => setUi(ui === 'momentum' ? 'classic' : 'momentum')}
      className={tone === 'white' ? 'm-button' : 'btn btn-white h-9 px-4 text-sm'}
    >
      {momentumText.sampleToggle(ui === 'momentum')}
    </button>
  )

  if (ui === 'momentum') {
    return <MomentumScreen name="Sample" timeZone={timeZone} menu={switchLook('white')} fetcher={fetcher} deleter={null} />
  }

  return (
    <div className="min-h-dvh">
      <header className="wash">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pt-5 sm:px-8">
          <Wordmark tone="white" className="h-8 w-auto sm:h-9" />
          {switchLook('line')}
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
