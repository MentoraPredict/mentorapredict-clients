import { describe, expect, it, vi } from 'vitest'
import { identitySimulated } from '../identity/userSimulated'
import { USER_MODEL } from '../identity/userViews'
import { createModelClient } from './client'
import { defineModel, type ModelDef } from './model'
import { createSimulatedGrpc, exampleRequest, GrpcError, grpcMethodsOf } from './simulated'
import { grpcTransport } from './transport'

const NOTES = 'x.NoteService'
const NOTE = defineModel({
  name: 'x.note',
  key: 'id',
  collection: 'notes',
  fields: {
    id: { type: 'char', label: 'Identificador', readonly: true },
    title: { type: 'char', label: 'Título', required: true },
    done: { type: 'boolean', label: 'Hecha' },
    owner: { type: 'char', label: 'Dueño', readonly: true },
  },
  operations: {
    search: { grpc: { service: NOTES, method: 'List' } },
    read: { grpc: { service: NOTES, method: 'Get' } },
    create: { grpc: { service: NOTES, method: 'Create' } },
    write: { grpc: { service: NOTES, method: 'Update' } },
    unlink: { grpc: { service: NOTES, method: 'Delete' } },
  },
  methods: { archive: { grpc: { service: NOTES, method: 'Archive' } }, ghost: { grpc: { service: NOTES, method: 'Ghost' } } },
})

const server = () =>
  createSimulatedGrpc(
    [
      {
        model: NOTE,
        records: [
          { id: 'n1', title: 'Beta', done: false, owner: 'ana' },
          { id: 'n2', title: 'Alfa', done: true, owner: 'ana' },
          { id: 'n3', title: 'Gamma', done: false, owner: 'luis' },
        ],
        methods: { archive: (record, args) => ({ id: record.id, archived: true, because: args.because }) },
      },
    ],
  )

const failure = async (promise: Promise<unknown>) => {
  try {
    await promise
  } catch (error) {
    return error as GrpcError
  }
  throw new Error('it did not fail')
}

describe('the simulated gRPC server', () => {
  it('lists the methods that the models declare, with the model and the operation that each one serves', () => {
    const methods = server().methods()
    expect(methods.map((method) => method.id)).toEqual([
      `${NOTES}/List`,
      `${NOTES}/Get`,
      `${NOTES}/Create`,
      `${NOTES}/Update`,
      `${NOTES}/Delete`,
      `${NOTES}/Archive`,
      `${NOTES}/Ghost`,
    ])
    expect(methods.find((method) => method.method === 'Archive')).toMatchObject({ model: 'x.note', kind: 'method', operation: 'archive' })
    expect(grpcMethodsOf([USER_MODEL]).map((method) => method.method)).toEqual(['ListUsers', 'UpdateUser', 'RevokeSessions'])
  })

  it('searches by equality, orders, and pages, and wraps the list in the collection of the model', async () => {
    const grpc = server()
    const all = (await grpc.unary(NOTES, 'List', {})) as { notes: { id: string }[] }
    expect(all.notes.map((note) => note.id)).toEqual(['n1', 'n2', 'n3'])
    const mine = (await grpc.unary(NOTES, 'List', { owner: 'ana', order: 'title' })) as { notes: { id: string }[] }
    expect(mine.notes.map((note) => note.id)).toEqual(['n2', 'n1'])
    const page = (await grpc.unary(NOTES, 'List', { order: 'title desc', offset: 1, limit: 1 })) as { notes: { id: string }[] }
    expect(page.notes.map((note) => note.id)).toEqual(['n1'])
    expect((await failure(grpc.unary(NOTES, 'List', { nope: 1 }))).code).toBe('invalid_argument')
  })

  it('reads, creates, writes and deletes, and ignores the values that the model marks as read only', async () => {
    const grpc = server()
    expect(await grpc.unary(NOTES, 'Get', { id: 'n1' })).toMatchObject({ title: 'Beta' })
    expect((await failure(grpc.unary(NOTES, 'Get', { id: 'zzz' }))).code).toBe('not_found')

    const made = (await grpc.unary(NOTES, 'Create', { title: 'Nueva', owner: 'intruso', id: 'mio' })) as { id: string; owner?: string }
    expect(made.id).toBe('x.note-1')
    expect(made.owner).toBeUndefined()
    expect((await failure(grpc.unary(NOTES, 'Create', { title: '  ' }))).message).toContain('Título')

    expect(await grpc.unary(NOTES, 'Update', { id: 'n1', title: 'Cambiada', owner: 'otro' })).toMatchObject({ title: 'Cambiada', owner: 'ana' })
    await grpc.unary(NOTES, 'Delete', { id: 'n1' })
    expect((await failure(grpc.unary(NOTES, 'Get', { id: 'n1' }))).code).toBe('not_found')
  })

  it('runs the methods of the model, and says "unimplemented" for the ones it declares but does not have, and for unknown ones', async () => {
    const grpc = server()
    expect(await grpc.unary(NOTES, 'Archive', { id: 'n2', because: 'viejo' })).toEqual({ id: 'n2', archived: true, because: 'viejo' })
    expect((await failure(grpc.unary(NOTES, 'Ghost', { id: 'n2' }))).code).toBe('unimplemented')
    expect((await failure(grpc.unary(NOTES, 'Nope', {}))).code).toBe('unimplemented')
    expect((await failure(grpc.unary(NOTES, 'Archive', { id: 'zzz' }))).code).toBe('not_found')
  })

  it('tells the screens when it goes back to the start with reset', async () => {
    const grpc = server()
    const heard = vi.fn()
    const stop = grpc.subscribe(heard)
    const before = grpc.version()
    await grpc.unary(NOTES, 'Delete', { id: 'n1' })
    expect(await failure(grpc.unary(NOTES, 'Get', { id: 'n1' }))).toMatchObject({ code: 'not_found' })

    grpc.reset()
    expect(heard).toHaveBeenCalledTimes(1)
    expect(grpc.version()).toBe(before + 1)
    expect(await grpc.unary(NOTES, 'Get', { id: 'n1' })).toMatchObject({ title: 'Beta' })
    // The numbers of the new records start again.
    expect(await grpc.unary(NOTES, 'Create', { title: 'Nueva' })).toMatchObject({ id: 'x.note-1' })
    stop()
    grpc.reset()
    expect(heard).toHaveBeenCalledTimes(1)
  })

  it('waits the latency that it was given', async () => {
    vi.useFakeTimers()
    try {
      const grpc = createSimulatedGrpc([{ model: NOTE, records: [{ id: 'n1', title: 'A' }] }], { latencyMs: 50 })
      let done = false
      const call = grpc.unary(NOTES, 'Get', { id: 'n1' }).then(() => (done = true))
      await vi.advanceTimersByTimeAsync(49)
      expect(done).toBe(false)
      await vi.advanceTimersByTimeAsync(1)
      await call
      expect(done).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it('knows the first record of a model, to prefill a request', () => {
    const grpc = server()
    expect(grpc.sampleId('x.note')).toBe('n1')
    expect(grpc.sampleId('nope')).toBeUndefined()
  })

  it('is the same client that the screens use: a model over this transport sees the failures that REST gives', async () => {
    const grpc = createSimulatedGrpc(identitySimulated)
    const users = createModelClient(USER_MODEL, grpcTransport(grpc))

    const list = await users.search({ method: 'LOCAL' })
    expect(list.ok && list.data.map((user) => user.username)).toEqual(['lparedes'])

    const id = grpc.sampleId('identity.user') ?? ''
    const changed = await users.write(id, { firstName: 'Marta', username: 'otro' })
    expect(changed.ok && changed.data).toMatchObject({ firstName: 'Marta', username: 'mlopez' })

    expect(await users.write('zzz', { firstName: 'X' })).toMatchObject({ ok: false, failure: 'not-found' })
    const revoked = await users.call('revokeSessions', id)
    expect(revoked.ok && revoked.data).toMatchObject({ userId: id })
  })
})

describe('the example of a request', () => {
  const methods = grpcMethodsOf([USER_MODEL, NOTE])
  const of = (method: string, model: ModelDef = NOTE) => {
    const found = methods.find((candidate) => candidate.method === method)
    if (!found) throw new Error(method)
    return exampleRequest(found, model, 'abc')
  }

  it('is a filter that matches everything for a search, the identifier for a call on one record, and the required values for a creation', () => {
    expect(of('List')).toEqual({})
    expect(of('Get')).toEqual({ id: 'abc' })
    expect(of('Delete')).toEqual({ id: 'abc' })
    expect(of('Archive')).toEqual({ id: 'abc' })
    expect(of('Create')).toEqual({ title: 'Ejemplo' })
    expect(of('UpdateUser', USER_MODEL)).toEqual({ id: 'abc', firstName: 'Nuevo valor' })
    expect(of('Update')).toEqual({ id: 'abc', title: 'Nuevo valor' })
  })
})
