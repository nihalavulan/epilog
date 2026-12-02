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
  loading: 'Loading your log…',
  failed: "Couldn't load your log. Refresh to try again.",
  empty: 'Nothing logged yet. Connect your AI below, then say “log my day”.',
  emptyRange: 'Nothing logged in this period.',
  showEarlier: 'Show earlier',
  loadingEarlier: 'Loading…',
  noEarlier: 'That’s everything from the last year.',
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
