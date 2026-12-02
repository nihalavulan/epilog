/**
 * User-facing words. The ONLY place feature names and screen text are defined.
 * Rename a concept here and it changes across the whole UI.
 */
export const labels = {
  entry: { singular: 'Entry', plural: 'Entries' },
  chapter: { singular: 'Chapter', plural: 'Chapters' },
  impact: { singular: 'Impact', plural: 'Impact' },
  evidence: { singular: 'Evidence', plural: 'Evidence' },
  epilog: { singular: 'Epilog', plural: 'Epilogs' },
} as const

/** Labels for the badge shown on non-production copies of the app. */
export const envText = {
  dev: 'Dev',
  local: 'Local',
} as const

/** The landing page people see before they sign in. */
export const landingText = {
  signIn: 'Sign in',
  heroTitle: 'A minute a day becomes the story of your work',
  heroBody: 'Tell your AI what you did today. Epilog keeps it, groups it, and later asks what difference it made.',
  testingNote: 'Epilog is in early testing. Only approved accounts can sign in for now.',

  sayTitle: 'Just say “log my day”',
  sayBody: 'In any chat with your AI, on your Mac, the web or your phone. It asks at most two questions, saves, and shows you what it kept.',
  chatTitle: 'Your AI',
  chatUser:
    'log my day: fixed the duplicate alerts bug with Priya, reviewed the new onboarding copy, and the faster exports went live this afternoon',
  chatSaved: 'Saved to Epilog for Wednesday, 2 December.',
  chatItems: [
    { what: 'Fixed the duplicate alerts bug, with Priya', chapter: 'Alert noise' },
    { what: 'Reviewed the new onboarding copy', chapter: 'Onboarding' },
    { what: 'Faster exports went live', chapter: 'Faster exports', shipped: true },
  ],
  chatFollowUp: 'Faster exports shipped, so I’ll ask what difference it made on 16 December.',
  chatReply: 'Reply…',

  storyTitle: 'Days add up to Chapters',
  storyBody:
    'Related work collects into Chapters. When one ships, Epilog checks back two weeks later and keeps the result in your words.',
  logTitle: 'Your log',
  logDays: [
    {
      day: 'Today',
      items: [
        { what: 'Fixed the duplicate alerts bug, with Priya', chapter: 'Alert noise' },
        { what: 'Faster exports went live', chapter: 'Faster exports' },
      ],
    },
    {
      day: 'Yesterday',
      items: [
        { what: 'Moved CSV export to a background job', chapter: 'Faster exports' },
        { what: 'Ran the weekly support review', chapter: null },
      ],
    },
  ],
  storyChapter: 'Faster exports',
  storyChapterStatus: 'Shipped 2 Dec',
  storyImpact: 'Exports of 10,000 rows went from 40 seconds to 6.',
  storyImpactBasis: 'Measured, 16 Dec',

  panels: [
    {
      title: 'Your words stay yours',
      body: 'What you say is saved word for word. A fix is added as a correction, and the original never changes.',
    },
    {
      title: 'Two questions, at most',
      body: 'If something important is missing, like why it mattered or who helped, you get one short follow-up.',
    },
    {
      title: 'Impact, only when it’s real',
      body: 'One check-in a day at most, only for work that shipped. Epilog never fills in a result for you.',
    },
  ],
  panelQuote: 'fixed the duplicate alerts bug with priya',
  panelCorrection: 'It was Tuesday, not today.',
  panelQuestions: ['Why did the alerts matter this week?', 'Did anyone else help?'],
  panelCheckIn: 'Faster exports shipped two weeks ago. What difference has it made?',
  panelCheckInAnswer: 'Support tickets about slow exports stopped.',

  privateTitle: 'Private by design',
  privatePoints: [
    { title: 'Only you can read your log', body: 'Every Entry is locked to your account. Nobody else can see it, including other Epilog users.' },
    { title: 'Your AI works as you', body: 'You allow it once with your own sign-in. It can add to your log, never anyone else’s.' },
    { title: 'Disconnect any time', body: 'Remove Epilog from your AI app and its access ends. Your log stays here.' },
  ],

  endTitle: 'Start your log today',
  endBody: 'Sign in, connect your AI once, and say “log my day” tonight.',
  endButton: 'Sign in with Google',
  footer: 'Every story needs an epilog.',
} as const

export const authText = {
  intro: 'Turn a minute a day with your own AI into a clear story of your impact at work.',
  googleLoading: 'Loading Google sign-in…',
  googleUnavailable: "Google sign-in couldn't load. Check your connection or any blockers, then refresh.",
  testingNote: 'Epilog is in early testing. Only approved accounts can sign in for now.',
  signedInAs: 'Signed in as',
  signedInBody: 'Your account is ready. Connect your AI once, then say “log my day” in any chat.',
  timeZone: 'Time zone',
  profileLoading: 'Setting up your account…',
  profileFailed: "Couldn't load your account details. Refresh to try again.",
  signOut: 'Sign out',
  signingOut: 'Signing out…',
  loading: 'Loading…',
  googleFailed: "Couldn't sign in with Google. Please try again.",
  offline: "Couldn't reach Epilog. Check your connection and try again.",
  configMissing: 'Epilog isn’t set up on this computer yet: the Supabase settings are missing.',
} as const

/** The "Allow access" page an AI app opens when it connects to Epilog, and the connect steps. */
export const connectText = {
  signInTitle: 'Sign in to connect your AI',
  signInBody: 'Your AI app wants to use your Epilog. Sign in first, then choose whether to allow it.',
  loading: 'Reading the request…',
  returning: 'Going back to your AI app…',
  title: (app: string) => `Allow ${app} to use your Epilog?`,
  from: (host: string) => `Returns to ${host}`,
  unnamedApp: 'this AI app',
  canDo: 'It will be able to:',
  abilities: [
    'Read your log: Entries, Chapters and Impact',
    'Save new Entries, corrections and check-in answers',
  ],
  cannotDo:
    'It can’t edit your original words or reach anyone else’s data. You can disconnect it any time in your AI app.',
  account: 'Your Epilog account',
  allow: 'Allow',
  deny: 'Deny',
  notYou: 'Not you? Sign out',
  missingRequest: 'This page opens from your AI app when you connect Epilog. Start again from your AI app.',
  requestFailed: 'This request has expired or was already used. Start connecting again from your AI app.',
  decisionFailed: 'Couldn’t save your choice. Start connecting again from your AI app.',
  badReturn: 'Your AI app gave an address Epilog won’t open. Start connecting again from your AI app.',
  connectTitle: 'Connect your AI',
  connectSteps: [
    'In Claude, open Settings → Connectors → Add custom connector.',
    'Name it Epilog and paste this address:',
    'Sign in and choose Allow when Epilog asks.',
  ],
  connectAfter: 'Then say “log my day” in any new chat, on your Mac, the web or your phone.',
} as const

/** The signed-in person's own log: what they (and their AI) saved. */
export const logText = {
  title: 'Your log',
  subtitle: (timeZone: string) => `Newest first, dated in ${timeZone} time.`,
  loading: 'Loading your log…',
  failed: "Couldn't load your log. Refresh to try again.",
  empty: 'Nothing logged yet. Connect your AI once, then say “log my day” in any chat.',
  emptyTitle: 'Your first day starts here',
  emptyRange: 'Nothing logged in this period.',
  showEarlier: 'Show earlier',
  loadingEarlier: 'Loading…',
  noEarlier: 'That’s everything from the last year.',
  connectHint: 'Your AI saves here when you say “log my day”.',
  chaptersTitle: 'Chapters',
  noChapter: 'No Chapter',
  yourWords: 'Your words',
  correction: 'Correction',
  outcome: 'Result',
  why: 'Why',
  whoHelped: 'With',
  impact: 'Impact',
  basis: { noticed: 'noticed', feedback: 'feedback', measured: 'measured' } as Record<string, string>,
  items: (n: number) => (n === 1 ? '1 item' : `${n} items`),
} as const
