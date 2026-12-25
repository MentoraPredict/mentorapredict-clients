import { useCallback, useRef, useState, type FormEvent } from 'react'
import { Megaphone, Pin } from 'lucide-react'
import { useApi } from '@/api/apiContext'
import type { ApiResult, Failure } from '@/api/client'
import { useQuery } from '@/api/useQuery'
import { Badge } from '@/components/atoms/Badge'
import { Button } from '@/components/atoms/Button'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { EmptyState } from '@/components/molecules/EmptyState'
import { TextareaField } from '@/components/molecules/TextareaField'
import { TextField } from '@/components/molecules/TextField'
import { useToast } from '@/components/molecules/Toast'
import { listarAnuncios, publicarAnuncio, type Anuncio, type Aula } from './api'
import { FailureNotice } from '@/components/molecules/FailureNotice'
import { formatDateTime } from './format'
import { LoadingBlock } from '@/components/molecules/LoadingBlock'
import { moduleActionFailureTexts, moduleFailureTexts } from '../failures'

const TITLE_MAX = 200
const CONTENT_MAX = 10_000

interface Errors {
  titulo?: string
  contenido?: string
}

function publishFailureTexts(failure: Failure) {
  switch (failure) {
    case 'conflict':
      return {
        title: 'El aula está cerrada',
        body: 'Un aula cerrada no admite anuncios nuevos, pero conserva los publicados.',
      }
    case 'forbidden':
      return {
        title: 'No puede publicar anuncios',
        body: 'Solo el docente titular o un administrador de la institución puede publicarlos.',
      }
    case 'not-found':
      return { title: 'Aula no encontrada', body: 'Su institución no tiene esta aula o usted no tiene acceso.' }
    case 'invalid':
      return { title: 'Revise los datos', body: 'El título o el contenido del anuncio no son válidos.' }
    case 'unavailable':
      return {
        title: 'No se confirmó la publicación',
        body: 'Puede reintentar: el mismo reintento devuelve el anuncio publicado y no lo duplica.',
      }
    default:
      return moduleActionFailureTexts(failure)
  }
}

/** Pinned first, then the most recent, without depending on the order of the answer. */
function inReadingOrder(items: Anuncio[]) {
  return [...items].sort((a, b) => {
    if (a.fijado !== b.fijado) return a.fijado ? -1 : 1
    return new Date(b.publicadoEn).getTime() - new Date(a.publicadoEn).getTime()
  })
}

interface PublishFormProps {
  aulaId: string
  onPublished: (anuncio: Anuncio) => void
}

function PublishForm({ aulaId, onPublished }: PublishFormProps) {
  const api = useApi()
  const toast = useToast()
  const [titulo, setTitulo] = useState('')
  const [contenido, setContenido] = useState('')
  const [fijado, setFijado] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<ApiResult<Anuncio> | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLTextAreaElement>(null)
  // The key survives a failed request, so a retry returns the first announcement instead of a second.
  const key = useRef<string | null>(null)

  const validate = (): Errors => {
    const next: Errors = {}
    const cleanTitle = titulo.trim()
    const cleanContent = contenido.trim()
    if (!cleanTitle) next.titulo = 'Escriba el título del anuncio.'
    else if (cleanTitle.length > TITLE_MAX) next.titulo = `El título admite hasta ${TITLE_MAX} caracteres.`
    if (!cleanContent) next.contenido = 'Escriba el contenido del anuncio.'
    else if (cleanContent.length > CONTENT_MAX)
      next.contenido = `El contenido admite hasta ${CONTENT_MAX.toLocaleString('es-EC')} caracteres.`
    return next
  }

  const publish = async () => {
    if (sending) return
    const next = validate()
    setErrors(next)
    if (next.titulo) return titleRef.current?.focus()
    if (next.contenido) return contentRef.current?.focus()

    const idempotencyKey = (key.current ??= crypto.randomUUID())
    setSending(true)
    setResult(null)
    const answer = await publicarAnuncio(
      api,
      aulaId,
      { titulo: titulo.trim(), contenido: contenido.trim(), fijado },
      idempotencyKey,
    )
    setSending(false)
    setResult(answer)
    if (!answer.ok) return

    key.current = null
    setTitulo('')
    setContenido('')
    setFijado(false)
    toast({ message: 'Anuncio publicado' })
    onPublished(answer.data)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void publish()
  }

  return (
    <Card className="p-6">
      <h3 className="mb-4 text-lg font-bold">Nuevo anuncio</h3>
      <form noValidate onSubmit={submit} className="flex flex-col gap-5">
        <TextField
          ref={titleRef}
          label="Título del anuncio"
          hint={`Hasta ${TITLE_MAX} caracteres.`}
          error={errors.titulo}
          value={titulo}
          onChange={(event) => setTitulo(event.target.value)}
          readOnly={sending}
          maxLength={TITLE_MAX}
          autoComplete="off"
          required
        />
        <TextareaField
          ref={contentRef}
          label="Contenido del anuncio"
          hint={`Hasta ${CONTENT_MAX.toLocaleString('es-EC')} caracteres.`}
          error={errors.contenido}
          value={contenido}
          onChange={(event) => setContenido(event.target.value)}
          readOnly={sending}
          maxLength={CONTENT_MAX}
          required
        />
        <label className="flex min-h-11 items-start gap-3 py-1.5">
          <input
            type="checkbox"
            className="mt-1 size-4 accent-brand"
            checked={fijado}
            disabled={sending}
            onChange={(event) => setFijado(event.target.checked)}
          />
          <span>
            Fijar el anuncio
            <span className="block text-sm text-ink-soft">Aparecerá primero en la lista del aula.</span>
          </span>
        </label>
        {result && !result.ok && (
          <FailureNotice
            failure={result.failure}
            {...publishFailureTexts(result.failure)}
            onRetry={() => void publish()}
          />
        )}
        <div>
          <Button type="submit" busy={sending}>
            {sending ? 'Publicando…' : 'Publicar anuncio'}
          </Button>
        </div>
      </form>
    </Card>
  )
}

function AnuncioRow({ anuncio }: { anuncio: Anuncio }) {
  return (
    <li>
      <Card className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-lg font-bold break-words">{anuncio.titulo}</h3>
          {anuncio.fijado && (
            <Badge tone="brand">
              <Pin className="size-3.5" aria-hidden="true" />
              Fijado
            </Badge>
          )}
        </div>
        <p className="whitespace-pre-line break-words text-ink-soft">{anuncio.contenido}</p>
        <div className="flex flex-col gap-1 text-sm text-ink-soft">
          <p>
            Publicado el{' '}
            <time dateTime={anuncio.publicadoEn}>{formatDateTime(anuncio.publicadoEn)}</time>
          </p>
          <p className="font-mono text-xs break-all">Autor: {anuncio.autorId}</p>
        </div>
      </Card>
    </li>
  )
}

function Announcements({ items, canManage }: { items: Anuncio[]; canManage: boolean }) {
  if (items.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={Megaphone}
          title={canManage ? 'Aún no hay anuncios. Publique el primero para avisar al curso.' : 'Aún no hay anuncios en esta aula.'}
        >
          {canManage ? 'Lo que publique lo verá todo el curso.' : 'Cuando el docente publique uno, lo verá aquí.'}
        </EmptyState>
      </Card>
    )
  }
  return (
    <ul className="flex flex-col gap-3">
      {items.map((anuncio) => (
        <AnuncioRow key={anuncio.id} anuncio={anuncio} />
      ))}
    </ul>
  )
}

interface AnunciosAulaProps {
  aula: Aula
  canManage: boolean
}

/** Announcements of one classroom: everyone reads; the titular teacher and administrators publish. */
export function AnunciosAula({ aula, canManage }: AnunciosAulaProps) {
  const api = useApi()
  const [published, setPublished] = useState<Anuncio[]>([])
  const load = useCallback(() => listarAnuncios(api, aula.id), [api, aula.id])
  const { result, reload } = useQuery(load)
  const closed = aula.estado === 'ARCHIVADA'

  const onPublished = (anuncio: Anuncio) => {
    setPublished((current) =>
      current.some((item) => item.id === anuncio.id) ? current : [...current, anuncio],
    )
  }

  const items = result?.ok
    ? inReadingOrder([
        ...result.data,
        ...published.filter((item) => !result.data.some((known) => known.id === item.id)),
      ])
    : null

  return (
    <section aria-labelledby="anuncios-title" className="flex flex-col gap-3">
      <h2 id="anuncios-title" className="text-xl font-bold">
        Anuncios
      </h2>
      {canManage && !closed && <PublishForm aulaId={aula.id} onPublished={onPublished} />}
      {canManage && closed && (
        <Alert tone="info" title="Anuncios en solo lectura">
          <p>El aula está cerrada: no se pueden publicar anuncios nuevos, pero los publicados siguen disponibles.</p>
        </Alert>
      )}
      {!result && <LoadingBlock label="Cargando los anuncios…" />}
      {result && !result.ok && (
        <FailureNotice failure={result.failure} {...moduleFailureTexts(result.failure)} onRetry={reload} />
      )}
      {items && <Announcements items={items} canManage={canManage} />}
    </section>
  )
}
