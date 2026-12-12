import { useRef, useState, type FormEvent } from 'react'
import { useApi } from '@/api/apiContext'
import type { Failure } from '@/api/client'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { PageHeader } from '@/components/molecules/PageHeader'
import { TextField } from '@/components/molecules/TextField'
import { RecordHistory } from '@/components/organisms/RecordHistory'
import { usePageTitle } from '@/pages/usePageTitle'
import { findUser, userHistoryPath } from '../identity/api'
import { FailureNotice } from '../identity/FailureNotice'
import { isUuid } from '../identity/validation'
import { UserLink } from './UserLink'

interface Chosen {
  userId: string
  /** What the administrator typed, to recognise the person. */
  label: string
}

export default function KeycloakLinksPage() {
  usePageTitle('Enlazar con Keycloak')
  const api = useApi()
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string>()
  const [searching, setSearching] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [user, setUser] = useState<Chosen | null>(null)
  // Grows with every change of the link, so the history is read again.
  const [changes, setChanges] = useState(0)
  const input = useRef<HTMLInputElement>(null)

  const choose = async (event: FormEvent) => {
    event.preventDefault()
    if (searching) return
    const value = typed.trim()
    if (!value) {
      setError('Escriba el identificador o el usuario local.')
      return input.current?.focus()
    }
    setError(undefined)
    setFailure(null)
    setUser(null)
    // A local user name has no hyphens, so it is never mistaken for an identifier.
    if (isUuid(value)) return setUser({ userId: value.toLowerCase(), label: value.toLowerCase() })
    setSearching(true)
    const answer = await findUser(api, value)
    setSearching(false)
    if (answer.ok) return setUser({ userId: answer.data.userId, label: value })
    setFailure(answer.failure)
  }

  return (
    <>
      <PageHeader
        title="Enlazar con cuentas de Keycloak"
        lead="Para quien ya tiene una cuenta en Keycloak: al enlazarla ingresa con ella y recibe sus roles de aquí. Nunca se enlaza solo porque coincida el correo."
      />
      <Card className="max-w-2xl p-6">
        <form noValidate onSubmit={(event) => void choose(event)} className="flex flex-col gap-5">
          <TextField
            ref={input}
            label="Usuario"
            hint="Su usuario local o el identificador (UUID) de su cuenta."
            error={error}
            value={typed}
            onChange={(event) => {
              setTyped(event.target.value)
              setFailure(null)
              setUser(null)
            }}
            maxLength={72}
            autoComplete="off"
            spellCheck={false}
            required
          />
          {failure && (
            <FailureNotice
              failure={failure}
              {...(failure === 'not-found' && {
                title: 'Usuario no encontrado',
                body: 'No hay un usuario local con ese nombre.',
              })}
            />
          )}
          <div>
            <Button type="submit" busy={searching}>
              {searching ? 'Buscando…' : 'Elegir usuario'}
            </Button>
          </div>
        </form>
      </Card>
      {user && (
        <RecordHistory key={user.userId} path={userHistoryPath(user.userId)} version={changes}>
          <UserLink userId={user.userId} label={user.label} onChanged={() => setChanges((count) => count + 1)} />
        </RecordHistory>
      )}
    </>
  )
}
