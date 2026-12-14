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
  navHow: 'How it works',
  navPrivacy: 'Privacy',
  signIn: 'Sign in',
  heroTitle: 'A minute a day becomes the story of your work',
  heroBody: 'Tell your AI what you did today. Epilog keeps it, groups it, and later asks what difference it made.',
  testingNote: 'Epilog is in early testing. Only approved accounts can sign in for now.',
  scrollHint: 'See how it works',

  // The pinned "how it works" story: one headline, three highlighted verbs, three pictures.
  howBefore: 'Your AI',
  howWords: ['logs', 'groups', 'follows up'],
  howJoin: ['your day,', 'the work and', 'on what shipped'],
  howCaptions: [
    'Say “log my day” in any chat. It asks at most two questions, then saves your words.',
    'Related work collects into Chapters, so a month of days reads like a story.',
    'Two weeks after something ships, Epilog asks what difference it made, and keeps your answer.',
  ],

  chatTitle: 'Your AI',
  chatUser:
    'log my day: fixed the duplicate alerts bug with Priya, reviewed the new onboarding copy, and the faster exports went live this afternoon',
  chatSaved: 'Saved to Epilog for Wednesday, 2 December.',
  chatItems: [
    { what: 'Fixed the duplicate alerts bug, with Priya', chapter: 'Alert noise', shipped: false },
    { what: 'Reviewed the new onboarding copy', chapter: 'Onboarding', shipped: false },
    { what: 'Faster exports went live', chapter: 'Faster exports', shipped: true },
  ],
  chatFollowUp: 'Faster exports shipped, so I’ll ask what difference it made on 16 December.',
  chatReply: 'Reply…',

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
  storyChapterItems: '6 items over 9 days',

  checkInAsk: 'Faster exports shipped two weeks ago. What difference has it made?',
  checkInAnswer: 'Exports of 10,000 rows went from 40 seconds to 6, and the support tickets about slow exports stopped.',
  checkInSaved: 'Saved as Impact on Faster exports.',
  storyImpact: 'Exports of 10,000 rows went from 40 seconds to 6.',
  storyImpactBasis: 'Measured, 16 Dec',

  // The moving wall of Chapters.
  wallTitle: 'Every day adds a page',
  wallBody: 'Months later, the work is still there: what you did, why it mattered, and what came of it.',
  wall: [
    { chapter: 'Faster exports', line: 'Shipped 2 Dec', detail: 'Exports went from 40s to 6s', tone: 'wash' },
    { chapter: 'Alert noise', line: '9 items', detail: 'Duplicate alerts grouped', tone: 'wash-plum' },
    { chapter: 'Onboarding', line: 'In progress', detail: 'New welcome copy reviewed', tone: 'wash-teal' },
    { chapter: 'Billing migration', line: 'Shipped 14 Nov', detail: 'No failed renewals since', tone: 'wash-amber' },
    { chapter: 'Hiring loop', line: '4 items', detail: 'Interview guide written', tone: 'wash-lilac' },
    { chapter: 'Mobile release', line: 'Shipped 28 Oct', detail: 'Crash rate halved', tone: 'wash-night' },
    { chapter: 'Design system', line: '12 items', detail: 'Buttons and forms merged', tone: 'wash-teal' },
    { chapter: 'Support review', line: 'Every Friday', detail: 'Top 5 issues shared', tone: 'wash' },
    { chapter: 'Security audit', line: 'Shipped 3 Nov', detail: 'All findings closed', tone: 'wash-night' },
    { chapter: 'Pricing page', line: 'In progress', detail: 'Two layouts tested', tone: 'wash-amber' },
    { chapter: 'Data pipeline', line: '7 items', detail: 'Nightly job down to 12 min', tone: 'wash-plum' },
    { chapter: 'Q1 planning', line: '3 items', detail: 'Roadmap draft shared', tone: 'wash-lilac' },
  ],

  // Works wherever the person talks to their AI.
  everywhereTitle: 'Wherever you talk to your AI',
  everywhereBody: 'Connect Epilog once. Then “log my day” works in any new chat, on your Mac, the web or your phone.',
  everywherePlaces: ['Claude on Mac', 'Claude on the web', 'Claude on iPhone', 'Claude on Android', 'Any new chat', 'Any time of day'],

  // The dark section: headline assembles on scroll, then tabs over colour panels.
  controlTitle: 'Your log, under your control',
  controlTabs: [
    {
      tab: 'Your words',
      panels: [
        { title: 'Word for word', body: 'What you say is saved exactly. A fix is added as a correction; the original never changes.', card: 'words', tone: 'wash' },
        { title: 'Two questions, at most', body: 'Only when something important is missing, like why it mattered or who helped.', card: 'questions', tone: 'wash-lilac' },
        { title: 'Never made up', body: 'Results come from you. Epilog never fills in a number, a reason or a name.', card: 'checkin', tone: 'wash-plum' },
      ],
    },
    {
      tab: 'Your story',
      panels: [
        { title: 'Chapters', body: 'Related work groups itself, so you see a project, not a pile of days.', card: 'chapter', tone: 'wash-teal' },
        { title: 'Impact', body: 'What changed after something shipped, with how you know: noticed, told or measured.', card: 'impact', tone: 'wash-amber' },
        { title: 'Recaps on request', body: 'Ask “what did I do last week?” and get an answer from your log, nothing else.', card: 'recap', tone: 'wash' },
      ],
    },
    {
      tab: 'Your privacy',
      panels: [
        { title: 'Only you can read it', body: 'Every Entry is locked to your account. No other Epilog user can see it.', card: 'private', tone: 'wash-night' },
        { title: 'Your AI works as you', body: 'You allow it once with your own sign-in. It can add to your log, never anyone else’s.', card: 'allow', tone: 'wash-lilac' },
        { title: 'Disconnect any time', body: 'Remove Epilog from your AI app and its access ends. Your log stays here.', card: 'disconnect', tone: 'wash-plum' },
      ],
    },
  ],
  cards: {
    quote: 'fixed the duplicate alerts bug with priya',
    correction: 'It was Tuesday, not today.',
    questions: ['Why did the alerts matter this week?', 'Did anyone else help?'],
    checkInAsk: 'What difference has Faster exports made?',
    checkInAnswer: 'Too early to tell.',
    checkInLater: 'I’ll ask again on 30 December.',
    chapterItems: ['Moved CSV export to a background job', 'Added progress to the export screen', 'Faster exports went live'],
    impactBasis: 'Measured',
    recapAsk: 'what did I do last week?',
    recapLines: ['Shipped Faster exports', 'Grouped duplicate alerts with Priya', 'Reviewed the onboarding copy'],
    privateLabel: 'Who can see this',
    privateValue: 'Only you',
    allowTitle: 'Allow Claude to use your Epilog?',
    allow: 'Allow',
    deny: 'Deny',
    connected: 'Epilog connector',
    connectedOff: 'Turned off',
  },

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
  accountMenu: 'Account menu',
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
  subtitle: (timeZone: string) => `Newest first, week by week, dated in ${timeZone} time.`,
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
  days: (n: number) => (n === 1 ? '1 day' : `${n} days`),
  daysLogged: 'Days logged',
  itemsLogged: 'Items',
  shippedCount: 'Shipped',
  activityTitle: (days: number) => `Last ${days} days`,
  activityLess: 'Less',
  activityMore: 'More',
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  allChapters: 'All Chapters',
  filteringBy: (name: string) => `Showing only ${name}`,
  clearFilter: 'Show everything',
  thisWeek: 'This week',
  lastWeek: 'Last week',
  shippedThisWeek: 'Shipped',
  more: (n: number) => `+${n}`,
  showWords: 'Show your words',
  hideWords: 'Hide your words',
  showChapter: 'Show only this Chapter',
  sampleNote: 'Sample data: 120 made-up days to preview the log. Nothing here is real or saved.',
} as const

/** Deleting things that don't belong in the log. */
export const deleteText = {
  deleteItem: 'Delete',
  deleteItemLabel: (what: string) => `Delete “${what}”`,
  deleteEntry: 'Delete this entry',
  confirmItem: 'Delete this item? This can’t be undone.',
  confirmLastItem: 'Delete this item? It’s the only one, so the whole entry and your words go too. This can’t be undone.',
  confirmEntry: (items: number) =>
    `Delete this entry, your words and ${items === 1 ? 'its 1 item' : `all ${items} items`}? This can’t be undone.`,
  confirm: 'Delete',
  cancel: 'Cancel',
  deleting: 'Deleting…',
  failed: "Couldn't delete. Try again.",
} as const

/** Days off on the calendar, and the setting for them. */
export const daysOffText = {
  streak: 'Streak',
  streakHint: 'Work days logged in a row. Days off never break it.',
  weekend: 'Weekend',
  off: 'Day off',
  weekendsOff: 'Weekends off',
  daysOff: (names: string) => `Days off: ${names}`,
  customize: 'Customize',
  pickTitle: 'Which days are you usually off?',
  pickHint: 'Logging on a day off still counts.',
  done: 'Done',
  saveFailed: "Couldn't save your days off. Try again.",
} as const

/** The new full-screen look, and the switch to it in the account menu. */
export const momentumText = {
  toggle: 'New look',
  toggleHint: 'Try the full-screen design. Only changes this browser.',
  greeting: (hello: string, name: string) => (name ? `${hello}, ${name}.` : `${hello}.`),
  nothingYet: 'What did you work on today?',
  nothingYetHint: 'Tell your AI “log my day” and it lands here.',
  todayTitle: (n: number) => (n === 1 ? 'Today, 1 thing' : `Today, ${n} things`),
  moreToday: (n: number) => `and ${n} more`,
  streak: (n: number) => (n === 1 ? '1 day in a row' : `${n} days in a row`),
  openLog: 'Open your log',
  closeLog: 'Close',
  howToConnect: 'How to connect',
  chapters: 'Chapters',
  noChapters: 'No Chapters in progress.',
  impactFrom: (chapter: string) => `Impact on ${chapter}`,
  loading: 'Reading your log…',
  failed: "Couldn't load today. Refresh to try again.",
  sampleToggle: (on: boolean) => (on ? 'Back to the classic look' : 'Try the new look'),
} as const
