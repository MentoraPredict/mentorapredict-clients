import { BookOpen, CalendarCheck, ChartColumn, ClipboardList, Clock, FileCheck2, NotebookPen, Stamp, Table2 } from 'lucide-react-native'
import type { ModuleSection } from '@/navigation/types'
import { AttendanceScreen } from './attendance/AttendanceScreen'
import { ClassroomDetailScreen } from './classrooms/ClassroomDetailScreen'
import { ClassroomsScreen } from './classrooms/ClassroomsScreen'

/** Sections of module C (DOC-UXD-02, sections 5 and 9). Module C owns this folder and adds its screens here. */
export const moduleCSections: readonly ModuleSection[] = [
  {
    id: 'classrooms',
    icon: BookOpen,
    pages: [
      {
        path: '',
        label: 'Mis aulas',
        description: 'Consulte sus aulas, sus estudiantes y sus anuncios.',
        icon: BookOpen,
        screen: ClassroomsScreen,
        detail: ClassroomDetailScreen,
      },
    ],
  },
  {
    id: 'attendance',
    icon: CalendarCheck,
    pages: [
      {
        path: '',
        label: 'Asistencia',
        description: 'Consulta de la asistencia registrada.',
        icon: CalendarCheck,
        screen: AttendanceScreen,
      },
    ],
  },
  { id: 'grades', icon: NotebookPen },
  { id: 'my-grades', icon: Table2 },
  { id: 'tardiness', icon: Clock },
  { id: 'justifications', icon: FileCheck2 },
  { id: 'dashboard', icon: ChartColumn },
  { id: 'approvals', icon: Stamp },
  { id: 'reports', icon: ClipboardList },
]
