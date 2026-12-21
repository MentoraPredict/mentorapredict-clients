import {
  CalendarDays,
  CircleHelp,
  FileCheck2,
  FolderOpen,
  GraduationCap,
  Inbox,
  MessageSquare,
  ScrollText,
  Send,
  UsersRound,
} from 'lucide-react'
import type { Section } from '@/navigation/types'

/** Sections of module B (DOC-UXD-02, sections 5 and 9). Module B owns this folder. */
export const moduleBSections = [
  { id: 'enrollment', path: 'enrollment', label: 'Matrícula y expedientes', description: 'Matrícula y expedientes de estudiantes.', icon: GraduationCap, requiresModule: 'MOD-02' },
  { id: 'documents', path: 'documents', label: 'Documentos oficiales', description: 'Libretas y certificados.', icon: FileCheck2 },
  { id: 'family', path: 'family', label: 'Familia', description: 'Resumen de sus representados.', icon: UsersRound },
  { id: 'report-card', path: 'report-card', label: 'Libreta', description: 'Consulta y descarga de la libreta.', icon: ScrollText },
  { id: 'announcements', path: 'announcements', label: 'Comunicados', description: 'Comunicados de la institución.', icon: Send, requiresModule: 'MOD-05' },
  { id: 'messages', path: 'messages', label: 'Mensajes', description: 'Mensajes y comunicados.', icon: MessageSquare, requiresModule: 'MOD-05' },
  { id: 'notices', path: 'notices', label: 'Avisos', description: 'Avisos de la institución.', icon: MessageSquare, requiresModule: 'MOD-05' },
  { id: 'ask-help', path: 'ask-help', label: 'Pedir ayuda', description: 'Contacto con consejería estudiantil.', icon: CircleHelp, requiresModule: 'MOD-06' },
  { id: 'inbox', path: 'inbox', label: 'Bandeja', description: 'Alertas por atender.', icon: Inbox, requiresModule: 'MOD-06' },
  { id: 'cases', path: 'cases', label: 'Casos', description: 'Casos de acompañamiento.', icon: FolderOpen, requiresModule: 'MOD-06' },
  { id: 'agenda', path: 'agenda', label: 'Agenda', description: 'Intervenciones planificadas.', icon: CalendarDays, requiresModule: 'MOD-06' },
  { id: 'referrals', path: 'referrals', label: 'Derivar', description: 'Derivaciones a consejería estudiantil.', icon: Send, requiresModule: 'MOD-06' },
] as const satisfies readonly Section[]
