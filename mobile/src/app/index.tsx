import { HomeScreen } from '@/screens/HomeScreen'
import { SignInScreen } from '@/screens/SignInScreen'
import { useSessionContext } from '@/workspace/SessionContext'

export default function Index() {
  const { session } = useSessionContext()
  return session ? <HomeScreen /> : <SignInScreen />
}
