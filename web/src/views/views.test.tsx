import { createViewRegistry } from '@mentorapredict/core/orm/viewRegistry'
import type { FormView } from '@mentorapredict/core/orm/views'
import { USER_MODEL } from '@mentorapredict/core/identity/userViews'
import { act, render, renderHook, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ApiContext } from '@/api/apiContext'
import { createFakeApi } from '@/test/fakeApi'
import { appViews, useFormView, ViewsProvider } from './ViewsContext'
import { GrpcProvider, useModel } from './useModel'

const VIEW: FormView = {
  id: 'x.form',
  type: 'form',
  model: 'x',
  title: 'X',
  lead: 'X',
  areas: { intro: [], left: [{ id: 'a', type: 'field', name: 'a' }], right: [], tabs: [] },
}

describe('the views of the application', () => {
  it('has the views of the users, ready for the screens', () => {
    expect(appViews.ids()).toEqual(expect.arrayContaining(['identity.user.form', 'identity.user.list']))
  })

  it('draws the screen again when a module changes the view', () => {
    const registry = createViewRegistry([VIEW])
    const wrapper = ({ children }: { children: ReactNode }) => <ViewsProvider value={registry}>{children}</ViewsProvider>
    const { result } = renderHook(() => useFormView('x.form'), { wrapper })
    expect(result.current?.view.areas.left).toHaveLength(1)

    act(() => registry.extend({ view: 'x.form', module: 'm', ops: [{ op: 'append', target: 'left', items: [{ id: 'b', type: 'field', name: 'b' }] }] }))
    expect(result.current?.view.areas.left.map((node) => node.id)).toEqual(['a', 'b'])

    act(() => registry.withdraw('m'))
    expect(result.current?.view.areas.left).toHaveLength(1)
  })

  it('has nothing for a view that nobody defined', () => {
    const { result } = renderHook(() => useFormView('nobody.form'))
    expect(result.current).toBeUndefined()
  })
})

describe('useModel', () => {
  function Search({ onDone }: { onDone: (count: number) => void }) {
    const users = useModel(USER_MODEL)
    return (
      <button type="button" onClick={() => void users.search().then((answer) => onDone(answer.ok ? answer.data.length : -1))}>
        Buscar
      </button>
    )
  }

  it('goes by REST when the application has no gRPC client', async () => {
    const { api, fetcher } = createFakeApi({ 'GET /v1/users': { status: 200, body: { users: [{ userId: '1' }] } } })
    const done = vi.fn()
    render(
      <ApiContext.Provider value={api}>
        <Search onDone={done} />
      </ApiContext.Provider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    await waitFor(() => expect(done).toHaveBeenCalledWith(1))
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('goes by gRPC, and not by REST, when the application provides a client', async () => {
    const { api, fetcher } = createFakeApi()
    const unary = vi.fn(async () => ({ users: [{ userId: '1' }, { userId: '2' }] }))
    const done = vi.fn()
    render(
      <ApiContext.Provider value={api}>
        <GrpcProvider value={{ unary }}>
          <Search onDone={done} />
        </GrpcProvider>
      </ApiContext.Provider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }))
    await waitFor(() => expect(done).toHaveBeenCalledWith(2))
    expect(unary).toHaveBeenCalledWith('mentorapredict.identity.v1.UserService', 'ListUsers', {})
    expect(fetcher).not.toHaveBeenCalled()
  })
})
