import type { Failure } from '@mentorapredict/core/api'
import { Button } from '@/components/atoms/Button'
import { FailureNotice } from '../identity/FailureNotice'

interface LoadMoreProps {
  hasMore: boolean
  loading: boolean
  failure: Failure | null
  onPress: () => void
}

export function LoadMore({ hasMore, loading, failure, onPress }: LoadMoreProps) {
  return (
    <>
      {failure && <FailureNotice failure={failure} />}
      {hasMore && <Button variant="secondary" label={loading ? 'Cargando…' : 'Cargar más'} busy={loading} onPress={onPress} />}
    </>
  )
}
