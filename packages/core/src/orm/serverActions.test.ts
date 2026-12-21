import { describe, expect, it } from 'vitest'
import { USER_MODEL } from '../identity/userViews'
import { checkJava } from './javaCheck'
import {
  CODE_TEMPLATE,
  createMemoryActionStore,
  createServerActions,
  createStorageActionStore,
  EMPTY_DRAFT,
  problemsOf,
  systemActions,
  type ActionDraft,
} from './serverActions'

const SERVICE = 'mentorapredict.identity.v1.UserService'
const draft = (extra: Partial<ActionDraft> = {}): ActionDraft => ({
  ...EMPTY_DRAFT,
  name: 'Cerrar sesiones',
  model: 'identity.user',
  code: `return services.grpc("${SERVICE}", "RevokeSessions", Map.of("id", record.get("id")));`,
  ...extra,
})
const ids = () => {
  let n = 0
  return () => `id-${(n += 1)}`
}
const make = (store = createMemoryActionStore()) => createServerActions(() => [USER_MODEL], store, ids())
const custom = (actions: ReturnType<typeof make>) => actions.list().filter((action) => action.source === 'custom')

describe('systemActions', () => {
  it('has one action for each gRPC method that the models declare, with names and the Java that makes the call', () => {
    const actions = systemActions([USER_MODEL])
    expect(actions.map((action) => action.name)).toEqual(['Listar identity.user', 'Actualizar identity.user', 'Método revokeSessions de identity.user'])
    expect(actions.every((action) => action.source === 'system' && action.active)).toBe(true)
    expect(actions[0]?.id).toBe(`system.${SERVICE}/ListUsers`)
    expect(actions[0]?.code).toContain(`services.grpc("${SERVICE}", "ListUsers", request)`)
    expect(actions[0]?.code).toContain('Map.<String, Object>of()')
    expect(actions[1]?.code).toContain('Map.<String, Object>of("id", "", "firstName", "Nuevo valor")')
    expect(actions[2]?.help).toContain(`${SERVICE}/RevokeSessions`)
    expect(actions[2]?.help).toContain('revokeSessions')
  })

  it('writes Java that passes the check', () => {
    for (const action of systemActions([USER_MODEL])) expect(checkJava(action.code)).toEqual([])
    expect(checkJava(CODE_TEMPLATE)).toEqual([])
  })

  it('has none when no model goes over gRPC', () => {
    expect(systemActions([{ ...USER_MODEL, operations: {}, methods: {} }])).toEqual([])
  })
})

describe('problemsOf', () => {
  it('is empty for a good draft and names each wrong field otherwise', () => {
    expect(problemsOf(draft())).toEqual({})
    expect(problemsOf(EMPTY_DRAFT)).toEqual({ name: 'Escriba el nombre de la acción.' })
    expect(problemsOf(draft({ name: '  ' })).name).toBeDefined()
  })

  it('refuses code that does not pass the check, with its lines', () => {
    expect(problemsOf(draft({ code: '' })).code).toContain('Escriba el código')
    expect(problemsOf(draft({ code: 'a(\n"x' })).code).toBe('Línea 2: falta cerrar las comillas «"».\nLínea 1: falta cerrar «(» con «)».')
  })
})

describe('the server actions', () => {
  it('lists the ones of the system first and then the ones of the person', () => {
    const actions = make()
    const { action } = actions.create(draft()) as { action: { id: string } }
    const list = actions.list()
    expect(list).toHaveLength(4)
    expect(list.at(-1)?.id).toBe(action.id)
    expect(list.at(-1)?.source).toBe('custom')
    expect(actions.get(action.id)?.name).toBe('Cerrar sesiones')
  })

  it('refuses a wrong draft and says why, without adding anything', () => {
    const actions = make()
    expect(actions.create(draft({ code: 'a(' }))).toMatchObject({ ok: false, problems: { code: expect.any(String) } })
    expect(actions.create(draft({ name: '' }))).toMatchObject({ ok: false, problems: { name: expect.any(String) } })
    expect(custom(actions)).toHaveLength(0)
  })

  it('trims what is written', () => {
    const actions = make()
    expect(actions.create(draft({ name: '  Una  ', permission: ' p ' }))).toMatchObject({ ok: true, action: { name: 'Una', permission: 'p' } })
  })

  it('changes an action of the person and refuses to change one of the system', () => {
    const actions = make()
    const created = actions.create(draft())
    if (!created.ok) throw new Error('not created')
    expect(actions.update(created.action.id, draft({ name: 'Otro nombre' }))).toMatchObject({ ok: true, action: { name: 'Otro nombre', id: created.action.id } })
    expect(actions.get(created.action.id)?.name).toBe('Otro nombre')
    expect(actions.update(created.action.id, draft({ name: '' }))).toMatchObject({ ok: false })
    expect(actions.update(created.action.id, draft({ code: '{' }))).toMatchObject({ ok: false, problems: { code: expect.any(String) } })
    expect(actions.get(created.action.id)?.name).toBe('Otro nombre')

    const system = actions.list()[0]
    expect(actions.update(system?.id ?? '', draft())).toMatchObject({ ok: false, problems: { name: expect.stringContaining('del sistema') } })
  })

  it('deletes an action of the person and never one of the system', () => {
    const actions = make()
    const created = actions.create(draft())
    if (!created.ok) throw new Error('not created')
    expect(actions.remove(created.action.id)).toBe(true)
    expect(actions.remove(created.action.id)).toBe(false)
    expect(actions.remove(actions.list()[0]?.id ?? '')).toBe(false)
    expect(actions.list()).toHaveLength(3)
  })

  it('copies any action as one of the person, with its code', () => {
    const actions = make()
    const system = actions.list()[1]
    const copy = actions.duplicate(system?.id ?? '')
    expect(copy).toMatchObject({ name: 'Actualizar identity.user (copia)', source: 'custom', code: system?.code })
    expect(copy?.id).not.toBe(system?.id)
    expect(actions.list()).toHaveLength(4)
    expect(actions.duplicate('nope')).toBeUndefined()
  })

  it('tells the listeners of every change, and clear deletes only the ones of the person', () => {
    const actions = make()
    let heard = 0
    const stop = actions.subscribe(() => (heard += 1))
    const before = actions.version()
    actions.create(draft())
    actions.duplicate(actions.list()[0]?.id ?? '')
    expect(heard).toBe(2)
    expect(actions.version()).toBe(before + 2)
    actions.clear()
    expect(heard).toBe(3)
    expect(actions.list()).toHaveLength(3)
    stop()
    actions.create(draft())
    expect(heard).toBe(3)
  })

  it('sees a model that is registered later, because the models are asked for each time', () => {
    let models = [USER_MODEL]
    const actions = createServerActions(() => models, createMemoryActionStore(), ids())
    expect(actions.list()).toHaveLength(3)
    models = []
    expect(actions.list()).toHaveLength(0)
  })

  it('keeps the actions of the person in the store, and a new instance reads them', () => {
    const store = createMemoryActionStore()
    make(store).create(draft())
    expect(custom(make(store)).map((action) => action.name)).toEqual(['Cerrar sesiones'])
  })
})

describe('the storage store', () => {
  const fakeStorage = (initial?: string) => {
    let value = initial
    return {
      getItem: () => value ?? null,
      setItem: (_key: string, next: string) => void (value = next),
      read: () => value,
    }
  }

  it('saves as JSON and reads back', () => {
    const storage = fakeStorage()
    createServerActions(() => [USER_MODEL], createStorageActionStore(storage), ids()).create(draft())
    expect(storage.read()).toContain('Cerrar sesiones')
    const second = createServerActions(() => [USER_MODEL], createStorageActionStore(storage), ids())
    expect(second.list().at(-1)?.name).toBe('Cerrar sesiones')
  })

  it('leaves out what is damaged and never throws', () => {
    expect(createStorageActionStore(fakeStorage('{oops')).load()).toEqual([])
    expect(createStorageActionStore(fakeStorage('{"a":1}')).load()).toEqual([])
    expect(createStorageActionStore(fakeStorage('[1,{"id":"x"}]')).load()).toEqual([])
  })

  it('works without storage and when the storage refuses to write', () => {
    const memory = createStorageActionStore(undefined)
    memory.save([])
    expect(memory.load()).toEqual([])
    const full = createStorageActionStore({
      getItem: () => null,
      setItem: () => {
        throw new Error('full')
      },
    })
    expect(() => full.save([])).not.toThrow()
  })

  it('forces what it reads to be an action of the person', () => {
    const storage = fakeStorage(JSON.stringify([{ ...draft(), id: 'x', source: 'system' }]))
    expect(createStorageActionStore(storage).load()[0]?.source).toBe('custom')
  })
})
