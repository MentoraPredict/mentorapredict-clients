import { NotificationsScreen } from '@/screens/NotificationsScreen'
import { SignedInOnly } from '@/screens/SignedInOnly'

export default function NotificationsRoute() {
  return (
    <SignedInOnly>
      <NotificationsScreen />
    </SignedInOnly>
  )
}
