import { Card } from '@/components/atoms/Card'
import { Skeleton } from '@/components/atoms/Skeleton'

/** Local copy for module C: a module cannot import from another module. */
export function LoadingBlock({ label }: { label: string }) {
  return (
    <Card className="p-6">
      <div role="status" aria-label={label} className="flex flex-col gap-4">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
    </Card>
  )
}
