import { SearchScreen } from '@/screens/SearchScreen'
import { SignedInOnly } from '@/screens/SignedInOnly'

export default function SearchRoute() {
  return (
    <SignedInOnly>
      <SearchScreen />
    </SignedInOnly>
  )
}
