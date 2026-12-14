import { mcpUrl } from '../../config/environment.ts'
import { authText, connectText, logText } from '../../config/labels.ts'
import { Wordmark } from '../../components/Wordmark.tsx'
import { LogView } from '../log/LogView.tsx'
import { MomentumScreen } from '../momentum/MomentumScreen.tsx'
import { useUiChoice } from '../momentum/useUiChoice.ts'
import { browserTimeZone, saveDaysOff } from '../profile/profileRemote.ts'
import { useProfile } from '../profile/useProfile.ts'
import { type SignedInUser } from './authContext.ts'
import { AccountMenu } from './AccountMenu.tsx'

/** The one-time steps to connect an AI app, with this environment's MCP address. */
function ConnectCard() {
  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <h3 className="heading text-xl">{connectText.connectTitle}</h3>
      <p className="mt-1 text-sm leading-relaxed text-ink/60">{logText.connectHint}</p>
      <ol className="mt-4 space-y-3 text-sm leading-relaxed">
        {connectText.connectSteps.map((step, i) => (
          <li key={step} className="grid grid-cols-[22px_1fr] gap-2">
            <span className="grid h-[22px] w-[22px] place-items-center rounded-full bg-indigo text-xs font-medium text-white">
              {i + 1}
            </span>
            <span>
              {step}
              {i === 1 && (
                <code className="mt-2 block break-all rounded-lg bg-mist px-3 py-2 font-mono text-xs text-ink select-all">{mcpUrl}</code>
              )}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm leading-relaxed text-ink/60">{connectText.connectAfter}</p>
    </section>
  )
}

export function SignedInScreen({ user }: { user: SignedInUser }) {
  const profile = useProfile(user.id)
  const [ui, setUi] = useUiChoice()
  const menu = <AccountMenu user={user} ui={ui} onUiChange={setUi} />

  if (ui === 'momentum') {
    return (
      <MomentumScreen
        key={profile.status}
        name={user.name}
        timeZone={profile.status === 'ready' ? profile.profile.timeZone : browserTimeZone()}
        status={profile.status}
        menu={menu}
        connect={<ConnectCard />}
        daysOff={profile.status === 'ready' ? profile.profile.daysOff : undefined}
        saveDaysOff={(daysOff) => saveDaysOff(user.id, daysOff)}
      />
    )
  }

  return (
    <div className="min-h-dvh">
      <header className="wash">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 pt-5 sm:px-8">
          <Wordmark tone="white" className="h-8 w-auto sm:h-9" />
          {menu}
        </div>
        <div className="mx-auto max-w-6xl px-5 pt-14 pb-12 sm:px-8 sm:pt-20 sm:pb-16">
          <h1 className="display text-5xl sm:text-6xl">{logText.title}</h1>
          <p className="mt-3 text-white/75">
            {profile.status === 'ready' ? logText.subtitle(profile.profile.timeZone) : authText.profileLoading}
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
        {profile.status === 'loading' && <p className="text-ink/60">{authText.profileLoading}</p>}
        {profile.status === 'error' && (
          <p role="alert" className="text-base text-red-700">
            {authText.profileFailed}
          </p>
        )}
        {profile.status === 'ready' && (
          <LogView
            timeZone={profile.profile.timeZone}
            aside={<ConnectCard />}
            initialDaysOff={profile.profile.daysOff}
            saveDaysOff={(daysOff) => saveDaysOff(user.id, daysOff)}
          />
        )}
      </main>
    </div>
  )
}
