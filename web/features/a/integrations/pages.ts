import { Activity, Plug } from 'lucide-react'
import type { AppPage } from '@/navigation/types'

/** Options of the application "Integraciones". The side bar and the summary use them. */
export const integrationPages: readonly AppPage[] = [
  { path: '', label: 'Conexiones', description: 'n8n, webhooks y modelos de IA, con su clave y su estado.', icon: Plug },
  { path: 'deliveries', label: 'Envíos', description: 'Lo que se envió por cada conexión y si llegó.', icon: Activity },
]
