import { createApiClient } from '@mentorapredict/core/api'
import { render } from '@testing-library/react-native'
import { useEffect, type ReactNode } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import type { Services } from '@/auth/createSession'
import { createDemoFetch, DEMO_USER } from '@/demo/demoApi'
import { createDemoAuthClient } from '@/demo/demoSession'
import { DEMO_METHODS, demoPasswordSignIn } from '@/demo/demoSignIn'
import { SessionProvider, useSessionContext } from '@/workspace/SessionContext'

const METRICS = { frame: { x: 0, y: 0, width: 360, height: 740 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }

function testServices(fetcher: typeof fetch): Services {
  const auth = createDemoAuthClient()
  return { auth, api: createApiClient('', () => auth.getAccessToken(), fetcher), loadMethods: null, demo: { userId: DEMO_USER, methods: DEMO_METHODS, password: demoPasswordSignIn } }
}

function SignedIn({ roles, children }: { roles: string[]; children: ReactNode }) {
  const { session, signIn } = useSessionContext()
  useEffect(() => {
    void signIn(roles)
    // Only once: the test starts signed in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return session ? children : null
}

/** Renders a screen for a person with these roles, with the demo API and no delay. */
export function renderSignedIn(screen: ReactNode, roles: string[] = ['ADM'], fetcher = createDemoFetch(0)) {
  const services = testServices(fetcher)
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <SessionProvider services={services}>
        <SignedIn roles={roles}>{screen}</SignedIn>
      </SessionProvider>
    </SafeAreaProvider>,
  )
}
