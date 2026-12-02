/** Which copy of Epilog this is: the live site, the dev site, or `npm run dev` on a Mac. */
export type AppEnv = 'prod' | 'dev' | 'local'

export function parseAppEnv(value: string | undefined, isDevServer: boolean): AppEnv {
  if (value === 'prod' || value === 'dev' || value === 'local') return value
  return isDevServer ? 'local' : 'prod'
}
