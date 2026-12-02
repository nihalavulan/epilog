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
  signedInBody: 'Your account is ready. Connecting your AI comes next.',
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
