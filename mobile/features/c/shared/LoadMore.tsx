import type { Failure } from '@mentorapredict/core/api'
import { Button } from '@/components/atoms/Button'
import { FailureNotice } from '@/components/molecules/FailureNotice'

interface LoadMoreProps {
  hasMore: boolean
  loading: boolean
  failure: Failure | null
  onPress: () => void
  /** Custom wording for the failure of a further page. */
  texts?: { title?: string; body?: string }
  retryLabel?: string
}

export function LoadMore({ hasMore, loading, failure, onPress, texts, retryLabel }: LoadMoreProps) {
  return (
    <>
      {failure && <FailureNotice failure={failure} {...texts} onRetry={onPress} retryLabel={retryLabel} />}
      {hasMore && <Button variant="secondary" label={loading ? 'Cargando…' : 'Cargar más'} busy={loading} onPress={onPress} />}
    </>
  )
}
