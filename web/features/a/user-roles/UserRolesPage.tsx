import { useCallback, useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { ApiResult } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { usePageTitle } from '@/pages/usePageTitle'
import { listRoles, readUserRoles, type Role } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
import { LoadingBlock } from '../identity/LoadingBlock'
import { isUuid } from '../identity/validation'
import { UserRoles } from './UserRoles'

interface Data {
  assigned: string[]
  custom: Role[]
}

function Lookup({ userId }: { userId: string }) {
  const api = useApi()
  const load = useCallback(async (): Promise<ApiResult<Data>> => {
    const [user, roles] = await Promise.all([readUserRoles(api, userId), listRoles(api)])
    if (!user.ok) return user
    if (!roles.ok) return roles
    return { ok: true, status: 200, data: { assigned: user.data.roles, custom: roles.data.roles } }
  }, [api, userId])
  const { result, reload } = useQuery(load)

  if (!result) return <LoadingBlock label="Consultando los roles del usuario…" />
  if (!result.ok) {
    return (
      <FailureNotice
        failure={result.failure}
        {...(result.failure === 'not-found' && {
          title: 'Usuario no encontrado',
          body: 'Su institución no tiene un usuario con ese identificador.',
        })}
        onRetry={reload}
      />
    )
  }
  return <UserRoles userId={userId} assigned={result.data.assigned} custom={result.data.custom} />
}

export default function UserRolesPage() {
  usePageTitle('Roles de un usuario')
  const [userId, setUserId] = useState('')
  const [error, setError] = useState<string>()
  /** Each search is a new lookup, even for the same account. */
  const [search, setSearch] = useState<{ userId: string; count: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const value = userId.trim().toLowerCase()
    if (!isUuid(value)) {
      setError('Escriba un identificador con el formato UUID.')
      setSearch(null)
      return input.current?.focus()
    }
    setError(undefined)
    setSearch((current) => ({ userId: value, count: (current?.count ?? 0) + 1 }))
  }

  return (
    <>
      <PageHeader title="Roles de un usuario" lead="Consulte, asigne y retire los roles de una persona de su institución." />
      <Alert tone="info" title="Estas asignaciones todavía no cambian el ingreso">
        <p>
          Se guardan en el servicio de identidad. Mientras Keycloak emita los tokens, no cambian lo que la persona ve al
          ingresar.
        </p>
      </Alert>
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={submit} className="flex flex-col gap-5">
          <TextField
            ref={input}
            label="Identificador de la cuenta"
            hint="El UUID de la cuenta. La búsqueda de usuarios aún no está disponible."
            error={error}
            value={userId}
            onChange={(event) => {
              setUserId(event.target.value)
              // The roles on screen must always belong to the identifier on screen.
              setSearch(null)
            }}
            autoComplete="off"
            spellCheck={false}
            required
          />
          <div>
            <Button type="submit">Consultar</Button>
          </div>
        </form>
      </Card>
      {search && <Lookup key={search.count} userId={search.userId} />}
    </>
  )
}
