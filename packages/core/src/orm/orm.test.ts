import { describe, expect, it, vi } from 'vitest'
import type { ApiClient, ApiResult } from '../api'
import { USER_FORM_VIEW, USER_LIST_VIEW, USER_MODEL } from '../identity/userViews'
import { createModelClient, writable } from './client'
import { failureOfGrpc, grpcTransport, restTransport, routeTransport, type UnaryClient } from './transport'
import { createViewRegistry } from './viewRegistry'
import { extendView, type FormView } from './views'

const ok = <T>(data: T): ApiResult<T> => ({ ok: true, status: 200, data })

function fakeApi(answer: ApiResult<unknown> = ok({ users: [{ userId: 'u 1', firstName: 'Ana' }] })) {
  const send = vi.fn(async () => answer)
  return { api: { send } as unknown as ApiClient, send }
}

function fakeGrpc(answer: unknown | Error = { users: [{ userId: 'u1' }] }) {
  const unary = vi.fn<(service: string, method: string, request: unknown) => Promise<unknown>>(async () => {
    if (answer instanceof Error) throw answer
    return answer
  })
  return { client: { unary } satisfies UnaryClient, unary }
}

describe('a model over REST', () => {
  it('searches with the filter in the address and unwraps the list of the service', async () => {
    const { api, send } = fakeApi()
    const users = createModelClient(USER_MODEL, restTransport(api))
    const answer = await users.search({ method: 'LOCAL', active: true })
    expect(send).toHaveBeenCalledWith('GET', '/v1/users?method=LOCAL&active=true')
    expect(answer).toEqual(ok([{ userId: 'u 1', firstName: 'Ana' }]))
  })

  it('writes on one record, with the identifier in the path and only the values that the model lets through', async () => {
    const { api, send } = fakeApi(ok({}))
    const users = createModelClient(USER_MODEL, restTransport(api))
    await users.write('u 1', { firstName: 'Ana', username: 'hacker', unknown: 1 })
    expect(send).toHaveBeenCalledWith('PATCH', '/v1/users/u%201', { firstName: 'Ana' })
  })

  it('calls a method of the model on a record', async () => {
    const { api, send } = fakeApi(ok({}))
    await createModelClient(USER_MODEL, restTransport(api)).call('revokeSessions', 'u1')
    expect(send).toHaveBeenCalledWith('POST', '/v1/users/u1/session-revocations', {})
  })

  it('says so when the model does not declare the operation, without calling anything', async () => {
    const { api, send } = fakeApi()
    const answer = await createModelClient(USER_MODEL, restTransport(api)).unlink('u1')
    expect(answer).toMatchObject({ ok: false, failure: 'unexpected' })
    expect(send).not.toHaveBeenCalled()
  })

  it('keeps the failure of the service', async () => {
    const { api } = fakeApi({ ok: false, failure: 'forbidden', body: null })
    expect(await createModelClient(USER_MODEL, restTransport(api)).search()).toEqual({ ok: false, failure: 'forbidden', body: null })
  })
})

describe('the same model over gRPC', () => {
  it('sends the request to the service and the method of the binding, and unwraps the list', async () => {
    const { client, unary } = fakeGrpc()
    const answer = await createModelClient(USER_MODEL, grpcTransport(client)).search({ method: 'LOCAL' })
    expect(unary).toHaveBeenCalledWith('mentorapredict.identity.v1.UserService', 'ListUsers', { method: 'LOCAL' })
    expect(answer).toEqual(ok([{ userId: 'u1' }]))
  })

  it('puts the identifier in the request when the call is on one record', async () => {
    const { client, unary } = fakeGrpc({})
    await createModelClient(USER_MODEL, grpcTransport(client)).write('u1', { firstName: 'Ana', email: 'x@y' })
    expect(unary).toHaveBeenCalledWith('mentorapredict.identity.v1.UserService', 'UpdateUser', { id: 'u1', firstName: 'Ana' })
  })

  it.each([
    [7, 'forbidden'],
    [16, 'unauthenticated'],
    [5, 'not-found'],
    [14, 'unavailable'],
    ['ALREADY_EXISTS', 'conflict'],
    ['deadline_exceeded', 'unavailable'],
    [2, 'unexpected'],
    [undefined, 'unexpected'],
  ])('turns the status %s into the failure "%s" that the screens already know', (code, failure) => {
    expect(failureOfGrpc(code)).toBe(failure)
  })

  it('answers with a failure, and does not throw, when the call fails', async () => {
    const { client } = fakeGrpc(Object.assign(new Error('no'), { code: 7 }))
    expect(await createModelClient(USER_MODEL, grpcTransport(client)).search()).toEqual({ ok: false, failure: 'forbidden', body: null })
  })

  it('does not call when the binding has no gRPC method', async () => {
    const { client, unary } = fakeGrpc()
    const answer = await createModelClient({ ...USER_MODEL, operations: { search: { rest: { method: 'GET', path: '/x' } } } }, grpcTransport(client)).search()
    expect(answer).toMatchObject({ ok: false, failure: 'unexpected' })
    expect(unary).not.toHaveBeenCalled()
  })
})

describe('moving from REST to gRPC one operation at a time', () => {
  it('uses gRPC where the binding declares it and there is a client, and REST everywhere else', async () => {
    const rest = fakeApi(ok({}))
    const grpc = fakeGrpc({})
    const users = createModelClient(USER_MODEL, routeTransport(restTransport(rest.api), grpcTransport(grpc.client)))
    await users.write('u1', { firstName: 'Ana' })
    expect(grpc.unary).toHaveBeenCalledTimes(1)
    expect(rest.send).not.toHaveBeenCalled()

    // Reading one record has no gRPC method in the model, and no REST route either: nothing is called.
    await users.read('u1')
    expect(grpc.unary).toHaveBeenCalledTimes(1)
  })

  it('stays on REST when there is no gRPC client', async () => {
    const rest = fakeApi(ok({}))
    await createModelClient(USER_MODEL, routeTransport(restTransport(rest.api))).write('u1', { firstName: 'Ana' })
    expect(rest.send).toHaveBeenCalledWith('PATCH', '/v1/users/u1', { firstName: 'Ana' })
  })
})

describe('writable', () => {
  it('drops what the model does not declare and what it marks as read only', () => {
    expect(writable(USER_MODEL, { firstName: 'A', picture: 'p', username: 'u', active: false, extra: 1 })).toEqual({ firstName: 'A', picture: 'p' })
  })
})

const BASE: FormView = {
  id: 'x.form',
  type: 'form',
  model: 'x',
  title: 'X',
  lead: 'X',
  areas: {
    intro: [],
    left: [
      { id: 'a', type: 'field', name: 'a' },
      { id: 'b', type: 'field', name: 'b' },
    ],
    right: [],
    tabs: [{ id: 't', type: 'tab', label: 'T', children: [{ id: 'w', type: 'widget', widget: 'w' }] }],
  },
}

const ids = (items: { id: string }[]) => items.map((item) => item.id)

describe('extending a view', () => {
  const extend = (...ops: Parameters<typeof extendView>[1][number]['ops']) => extendView(BASE, [{ module: 'm', ops }])

  it('adds, moves, replaces and removes things by their id, in the order given', () => {
    const { view, skipped } = extend(
      { op: 'after', target: 'a', items: [{ id: 'c', type: 'field', name: 'c' }] },
      { op: 'before', target: 'a', items: [{ id: 'z', type: 'field', name: 'z' }] },
      { op: 'replace', target: 'b', items: [{ id: 'b2', type: 'field', name: 'b2' }] },
      { op: 'remove', target: 'z' },
      { op: 'append', target: 'right', items: [{ id: 'r', type: 'field', name: 'r' }] },
      { op: 'prepend', target: 'left', items: [{ id: 'first', type: 'field', name: 'first' }] },
    )
    expect(skipped).toEqual([])
    expect(ids(view.areas.left)).toEqual(['first', 'a', 'c', 'b2'])
    expect(ids(view.areas.right)).toEqual(['r'])
  })

  it('adds a tab, and adds to a tab that is already there', () => {
    const { view } = extend(
      { op: 'append', target: 'tabs', items: [{ id: 'notes', type: 'tab', label: 'Notas', children: [] }] },
      { op: 'append', target: 't', items: [{ id: 'w2', type: 'widget', widget: 'w2' }] },
      { op: 'append', target: 'notes', items: [{ id: 'w3', type: 'widget', widget: 'w3' }] },
    )
    const [tab, notes] = view.areas.tabs
    expect(ids(tab?.type === 'tab' ? tab.children : [])).toEqual(['w', 'w2'])
    expect(ids(notes?.type === 'tab' ? notes.children : [])).toEqual(['w3'])
  })

  it('changes some properties of a node, but never its id or its kind', () => {
    const { view } = extend({ op: 'modify', target: 'a', attrs: { label: 'Otro', invisible: true, id: 'hijack', type: 'tab' } })
    expect(view.areas.left[0]).toEqual({ id: 'a', type: 'field', name: 'a', label: 'Otro', invisible: true })
  })

  it('reports a change that points at nothing and applies the rest', () => {
    const { view, skipped } = extend({ op: 'remove', target: 'nope' }, { op: 'append', target: 'nowhere', items: [] }, { op: 'remove', target: 'b' })
    expect(skipped.map((item) => item.reason)).toEqual(['there is nothing with the id "nope"', 'there is no area, tab or list called "nowhere"'])
    expect(ids(view.areas.left)).toEqual(['a'])
  })

  it('does not touch the view that it starts from', () => {
    extend({ op: 'remove', target: 'a' })
    expect(ids(BASE.areas.left)).toEqual(['a', 'b'])
  })

  it('changes the columns of a list', () => {
    const { view } = extendView(USER_LIST_VIEW, [
      { module: 'm', ops: [{ op: 'remove', target: 'email' }, { op: 'append', target: 'columns', items: [{ id: 'active', field: 'active' }] }] },
    ])
    expect(view.columns.map((column) => column.id)).toEqual(['name', 'username', 'method', 'active'])
  })
})

describe('the registry of views', () => {
  it('gives the base view and applies the extensions by priority, then by order of arrival', () => {
    const registry = createViewRegistry([BASE])
    registry.extend({ view: 'x.form', module: 'late', priority: 200, ops: [{ op: 'append', target: 'left', items: [{ id: 'late', type: 'field', name: 'late' }] }] })
    registry.extend({ view: 'x.form', module: 'early', priority: 10, ops: [{ op: 'append', target: 'left', items: [{ id: 'early', type: 'field', name: 'early' }] }] })
    registry.extend({ view: 'x.form', module: 'same', ops: [{ op: 'append', target: 'left', items: [{ id: 'same', type: 'field', name: 'same' }] }] })
    expect(ids(registry.form('x.form')!.view.areas.left)).toEqual(['a', 'b', 'early', 'same', 'late'])
  })

  it('takes back what a module did, tells the screens, and knows nothing of other ids or kinds', () => {
    const registry = createViewRegistry([BASE])
    const heard = vi.fn()
    const stop = registry.subscribe(heard)
    registry.extend({ view: 'x.form', module: 'm', ops: [{ op: 'remove', target: 'a' }] })
    expect(ids(registry.form('x.form')!.view.areas.left)).toEqual(['b'])
    registry.withdraw('m')
    expect(ids(registry.form('x.form')!.view.areas.left)).toEqual(['a', 'b'])
    expect(heard).toHaveBeenCalledTimes(2)
    expect(registry.version()).toBe(2)
    stop()
    registry.define(BASE)
    expect(heard).toHaveBeenCalledTimes(2)

    expect(registry.form('nope')).toBeUndefined()
    expect(registry.list('x.form')).toBeUndefined()
  })

  it('lists the changes of a view in the order that they apply, and gives the view with none of them', () => {
    const registry = createViewRegistry([BASE])
    registry.extend({ view: 'x.form', module: 'late', priority: 200, ops: [{ op: 'remove', target: 'a' }] })
    registry.extend({ view: 'x.form', module: 'early', priority: 10, ops: [{ op: 'remove', target: 'b' }] })
    registry.extend({ view: 'other.form', module: 'elsewhere', ops: [] })
    expect(registry.extensionsOf('x.form').map((extension) => extension.module)).toEqual(['early', 'late'])
    expect(registry.base('x.form')).toBe(BASE)
    expect(registry.base('nope')).toBeUndefined()
  })

  it('accepts an extension before the view it changes is defined', () => {
    const registry = createViewRegistry()
    registry.extend({ view: 'x.form', module: 'm', ops: [{ op: 'remove', target: 'a' }] })
    expect(registry.form('x.form')).toBeUndefined()
    registry.define(BASE)
    expect(ids(registry.form('x.form')!.view.areas.left)).toEqual(['b'])
  })
})

describe('the views of the users', () => {
  const walk = (nodes: FormView['areas'][keyof FormView['areas']]): string[] =>
    nodes.flatMap((node) => (node.type === 'field' ? [node.name] : node.type === 'tab' ? walk(node.children) : []))

  it('only name fields that the model has', () => {
    const names = Object.values(USER_FORM_VIEW.areas).flatMap(walk)
    expect(names.length).toBeGreaterThan(0)
    for (const name of names) expect(USER_MODEL.fields).toHaveProperty(name)
    for (const column of USER_LIST_VIEW.columns) expect(USER_MODEL.fields).toHaveProperty(column.field)
    for (const name of USER_LIST_VIEW.searchFields) expect(USER_MODEL.fields).toHaveProperty(name)
    expect(USER_FORM_VIEW.model).toBe(USER_MODEL.name)
  })

  it('have unique ids in each view, so that an extension points at one thing', () => {
    const all = (nodes: FormView['areas'][keyof FormView['areas']]): string[] => nodes.flatMap((node) => [node.id, ...(node.type === 'tab' ? all(node.children) : [])])
    const form = Object.values(USER_FORM_VIEW.areas).flatMap(all)
    expect(new Set(form).size).toBe(form.length)
    const list = USER_LIST_VIEW.columns.map((column) => column.id)
    expect(new Set(list).size).toBe(list.length)
  })
})
