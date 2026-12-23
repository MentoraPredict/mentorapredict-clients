import { AboutScreen } from '@/screens/AboutScreen'
import { SignedInOnly } from '@/screens/SignedInOnly'

export default function AboutRoute() {
  return (
    <SignedInOnly>
      <AboutScreen />
    </SignedInOnly>
  )
}
