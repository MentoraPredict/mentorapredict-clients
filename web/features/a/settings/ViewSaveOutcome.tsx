import { Alert } from '@/components/molecules/Alert'

/** What the last action on the draft left to say: a note, the changes applied or the mistakes to fix. */
export function ViewSaveOutcome({ notice, applied, errors }: { notice: string; applied: number | null; errors: readonly string[] }) {
  return (
    <>
      <div role="status" className="min-h-5 text-sm font-semibold">
        {notice}
      </div>
      {applied !== null && (
        <Alert tone="success" title={applied === 1 ? 'Se aplicó 1 cambio' : `Se aplicaron ${applied} cambios`}>
          <p>Las pantallas que usan esta vista ya la dibujan así.</p>
        </Alert>
      )}
      {errors.length > 0 && (
        <Alert tone="danger" title="No se guardó nada: corrija esto primero">
          <ul className="list-disc pl-5">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </Alert>
      )}
    </>
  )
}
