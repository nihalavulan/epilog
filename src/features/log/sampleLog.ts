/**
 * Made-up log data for previewing the log on dev and local builds only
 * (/preview/log). Nothing here is ever saved or sent anywhere.
 */
import { addDays, type Log, type LogChapter, type LogEntry, type LogImpact, type LogItem } from './logRules.ts'

/** How many days of sample data to make. */
export const SAMPLE_DAYS = 120

/** A small seeded random number generator, so the sample looks the same on every load. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface SampleChapter {
  name: string
  purpose: string
  /** Days ago it started and, if it has, shipped. */
  started: number
  shipped: number | null
  work: string[]
  impact?: string
}

const CHAPTERS: SampleChapter[] = [
  {
    name: 'Faster exports',
    purpose: 'Cut CSV export time for large workspaces',
    started: 119,
    shipped: 74,
    work: [
      'Profiled the export job on the biggest workspace',
      'Moved exports to streaming writes',
      'Paired on the batching change for exports',
      'Fixed the timezone offset in exported dates',
      'Load-tested exports at 2M rows',
    ],
    impact: 'Exports for the largest customers went from 9 minutes to under 40 seconds.',
  },
  {
    name: 'Onboarding refresh',
    purpose: 'A shorter first run with clearer copy',
    started: 104,
    shipped: 41,
    work: [
      'Reviewed the new onboarding copy',
      'Built the workspace setup step',
      'Ran two usability sessions on the new first run',
      'Cut the welcome tour from 7 steps to 3',
      'Fixed the skipped-step bug in onboarding',
    ],
    impact: 'Support heard about onboarding confusion far less often in the two weeks after.',
  },
  {
    name: 'Alerts cleanup',
    purpose: 'Stop duplicate and noisy alerts',
    started: 86,
    shipped: 23,
    work: [
      'Fixed the duplicate alerts bug',
      'Grouped repeat alerts into one digest',
      'Wrote the alert rules doc',
      'Added mute for 24 hours',
      'Cleaned up stale alert subscriptions',
    ],
    impact: 'Alert volume per user dropped by about a third.',
  },
  {
    name: 'Mobile search',
    purpose: 'Search that works offline on phones',
    started: 52,
    shipped: 6,
    work: [
      'Prototyped the offline search index',
      'Tuned search ranking for short queries',
      'Built the recent searches list',
      'Fixed search crashing on Android 12',
    ],
  },
  {
    name: 'Billing v2',
    purpose: 'Usage-based plans and clearer invoices',
    started: 63,
    shipped: null,
    work: [
      'Drafted the usage metering design',
      'Reviewed invoice layouts with finance',
      'Built the plan comparison table',
      'Wrote migration steps for existing plans',
      'Paired on the proration edge cases',
    ],
  },
  {
    name: 'Design system',
    purpose: 'Shared components and tokens across the app',
    started: 120,
    shipped: null,
    work: [
      'Moved buttons to the shared tokens',
      'Documented the form field states',
      'Reviewed the new table component',
      'Replaced old icons with the new set',
    ],
  },
  {
    name: 'Q1 planning',
    purpose: 'Agree what the team takes on next quarter',
    started: 20,
    shipped: null,
    work: ['Wrote the Q1 proposal draft', 'Collected estimates from the team', 'Ran the planning review'],
  },
]

const OTHER_WORK = [
  'Reviewed three pull requests',
  'Had a 1:1 with my manager',
  'Interviewed a frontend candidate',
  'Helped support with a tricky customer question',
  'Fixed a flaky test in CI',
  'Wrote up the incident from Tuesday',
  'Mentored the new hire on the codebase',
  'Updated dependencies',
]

const PEOPLE = ['Priya', 'Sam', 'Lena', 'Omar', 'Jun', 'Ada']
const WHY = ['Customers kept asking for it', 'It was blocking the release', 'Our biggest account raised it', 'Cuts on-call noise']
const RESULTS = ['Merged', 'Done and shipped to staging', 'Signed off', 'Down from 12 to 3', 'Agreed with the team']

function pick<T>(list: T[], random: () => number): T {
  return list[Math.floor(random() * list.length)]
}

/** A Log with SAMPLE_DAYS days of made-up work ending today. */
export function makeSampleLog(today: string): Log {
  const random = seeded(42)
  const chapters: LogChapter[] = CHAPTERS.map((c, i) => {
    const shippedOn = c.shipped === null ? null : addDays(today, -c.shipped)
    const checkIn = shippedOn ? addDays(shippedOn, 14) : null
    return {
      chapter_id: `sample-chapter-${i}`,
      name: c.name,
      purpose: c.purpose,
      status: shippedOn ? 'shipped' : 'in_progress',
      shipped_on: shippedOn,
      check_in_on: checkIn && checkIn > today ? checkIn : null,
    }
  })

  const impacts: LogImpact[] = CHAPTERS.flatMap((c) => {
    if (c.shipped === null || !c.impact || c.shipped < 14) return []
    return [
      {
        chapter: c.name,
        noted_on: addDays(today, -c.shipped + 14),
        summary: c.impact,
        basis: c.name === 'Onboarding refresh' ? 'feedback' : 'measured',
        link: null,
        raw_text: c.impact,
      },
    ]
  })

  const entries: LogEntry[] = []
  let n = 0
  for (let ago = 0; ago < SAMPLE_DAYS; ago++) {
    const date = addDays(today, -ago)
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
    const weekend = weekday === 0 || weekday === 6
    if (random() > (weekend ? 0.12 : 0.88)) continue

    const active = CHAPTERS.map((c, i) => ({ c, i })).filter(({ c }) => ago <= c.started && (c.shipped === null || ago >= c.shipped))
    const entryCount = random() < 0.2 ? 2 : 1
    for (let e = 0; e < entryCount; e++) {
      const items: LogItem[] = []
      const shippingToday = e === 0 ? active.filter(({ c }) => c.shipped === ago) : []
      for (const { c, i } of shippingToday) {
        items.push(item(`Shipped ${c.name.toLowerCase()} to everyone`, i, c.name, 'Live for all workspaces'))
      }
      const count = weekend ? 1 : 1 + Math.floor(random() * 3)
      for (let k = 0; k < count; k++) {
        const done = new Set(entries.filter((x) => x.work_date === date).flatMap((x) => x.items.map((y) => y.what)))
        for (const y of items) done.add(y.what)
        if (active.length > 0 && random() < 0.78) {
          const { c, i } = pick(active, random)
          const what = pick(c.work, random)
          if (!done.has(what)) items.push(item(what, i, c.name))
        } else {
          const what = pick(OTHER_WORK, random)
          if (!done.has(what)) items.push(item(what, null, null))
        }
      }
      if (items.length === 0) continue
      const savedAt = `${date}T${String(17 + e * 2).padStart(2, '0')}:${String(10 + Math.floor(random() * 40))}:00Z`
      entries.push({
        entry_id: `sample-entry-${n++}`,
        work_date: date,
        saved_at: savedAt,
        raw_text: `log my day: ${items.map((x) => x.what.charAt(0).toLowerCase() + x.what.slice(1)).join(', ')}`,
        items,
        corrections: random() < 0.05 ? [{ raw_text: 'Actually that was with Lena, not Sam.', saved_at: savedAt }] : [],
      })
    }
  }
  return { today, from: addDays(today, -(SAMPLE_DAYS - 1)), to: today, entries, chapters, impacts }

  function item(what: string, chapterIndex: number | null, chapter: string | null, outcome?: string): LogItem {
    return {
      item_id: `sample-item-${n}-${what.length}-${Math.floor(random() * 1e9)}`,
      what,
      why: random() < 0.18 ? pick(WHY, random) : null,
      who_helped: random() < 0.25 ? pick(PEOPLE, random) : null,
      outcome: outcome ?? (random() < 0.2 ? pick(RESULTS, random) : null),
      chapter_id: chapterIndex === null ? null : `sample-chapter-${chapterIndex}`,
      chapter,
    }
  }
}

/** Reads the sample like fetchLog reads the database: only the days asked for. */
export function sampleFetcher(today: string) {
  const all = makeSampleLog(today)
  return async (from: string, to: string): Promise<Log> => ({
    ...all,
    from,
    to,
    entries: all.entries.filter((e) => e.work_date >= from && e.work_date <= to),
    impacts: all.impacts.filter((m) => m.noted_on >= from && m.noted_on <= to),
  })
}
