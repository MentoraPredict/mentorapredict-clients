import type { SimulatedModel } from '../orm/simulated'
import { USER_MODEL } from './userViews'

const user = (userId: string, username: string, firstName: string, surname: string, method: string, active: boolean, email = '') => ({
  userId,
  username,
  name: `${firstName} ${surname}`,
  firstName,
  surname,
  email,
  method,
  active,
})

/**
 * What the simulated gRPC server knows about identity-service while the real one has no gRPC: the users with
 * invented data, and the server side of the methods that are not CRUD.
 */
export const identitySimulated: readonly SimulatedModel[] = [
  {
    model: USER_MODEL,
    records: [
      user('11111111-1111-4111-8111-111111111111', 'mlopez', 'María', 'López', 'KEYCLOAK', true, 'maria.lopez@ue-prueba.edu.ec'),
      user('22222222-2222-4222-8222-222222222222', 'candrade', 'Carlos', 'Andrade', 'KEYCLOAK', true, 'carlos.andrade@ue-prueba.edu.ec'),
      user('33333333-3333-4333-8333-333333333333', 'lparedes', 'Lucía', 'Paredes', 'LOCAL', true),
      user('44444444-4444-4444-8444-444444444444', 'pcevallos', 'Patricia', 'Cevallos', 'KEYCLOAK', false, 'patricia.cevallos@ue-prueba.edu.ec'),
    ],
    methods: {
      revokeSessions: (record) => ({ userId: record.userId, revokedAt: new Date().toISOString() }),
    },
  },
]
