import { lazy } from 'react'
import {
  BookOpen,
  CalendarCheck,
  ChartColumn,
  ClipboardList,
  Clock,
  FileCheck2,
  NotebookPen,
  Stamp,
  Table2,
} from 'lucide-react'
import type { Section } from '@/navigation/types'

/** Sections of module C (DOC-UXD-02, sections 5 and 9). Module C owns this folder. */
export const moduleCSections = [
  {
    id: 'classrooms',
    path: 'aulas',
    label: 'Mis aulas',
    description: 'Aulas, estudiantes y cierre del año.',
    icon: BookOpen,
    page: lazy(() => import('./classrooms/AulasPage')),
  },
  { id: 'attendance', path: 'asistencia', label: 'Asistencia', description: 'Registro y consulta de asistencia.', icon: CalendarCheck, page: lazy(() => import('./attendance/AttendancePage')) },
  { id: 'grades', path: 'calificaciones', label: 'Calificaciones', description: 'Registro de calificaciones.', icon: NotebookPen },
  { id: 'my-grades', path: 'mis-calificaciones', label: 'Mis calificaciones', description: 'Consulta de sus calificaciones.', icon: Table2 },
  { id: 'tardiness', path: 'faltas-y-atrasos', label: 'Faltas y atrasos', description: 'Registro de faltas y atrasos.', icon: Clock },
  { id: 'justifications', path: 'justificaciones', label: 'Justificaciones', description: 'Revisión de justificaciones.', icon: FileCheck2 },
  { id: 'dashboard', path: 'tablero', label: 'Tablero', description: 'Estado de la institución.', icon: ChartColumn, requiresModule: 'MOD-08' },
  { id: 'approvals', path: 'aprobaciones', label: 'Aprobaciones y actas', description: 'Actas y excepciones por aprobar.', icon: Stamp },
  { id: 'reports', path: 'reportes', label: 'Reportes', description: 'Reportes y exportaciones.', icon: ClipboardList, requiresModule: 'MOD-08' },
] as const satisfies readonly Section[]
