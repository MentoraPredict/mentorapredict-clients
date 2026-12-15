import { createModelClient, type ModelClient } from '@mentorapredict/core/orm/client'
import type { ModelDef } from '@mentorapredict/core/orm/model'
import { grpcTransport, restTransport, routeTransport, type UnaryClient } from '@mentorapredict/core/orm/transport'
import { createContext, useContext, useMemo } from 'react'
import { useApi } from '@/api/apiContext'

const GrpcContext = createContext<UnaryClient | null>(null)

/**
 * Gives the application a gRPC client. From then on, every operation of a model that declares a gRPC method
 * goes by gRPC, and the others keep going by REST. Nothing else changes in the screens.
 */
export const GrpcProvider = GrpcContext.Provider

/** True when the application has a gRPC client, so that the operations that declare a gRPC method go by it. */
export const useHasGrpc = () => useContext(GrpcContext) !== null

/** The gRPC client of the application, or `null` while there is none. */
export const useGrpc = () => useContext(GrpcContext)

/** The operations of a model, over the transport that the application has. */
export function useModel<R = Record<string, unknown>>(model: ModelDef): ModelClient<R> {
  const api = useApi()
  const grpc = useContext(GrpcContext)
  return useMemo(
    () => createModelClient<R>(model, routeTransport(restTransport(api), grpc ? grpcTransport(grpc) : undefined)),
    [model, api, grpc],
  )
}
