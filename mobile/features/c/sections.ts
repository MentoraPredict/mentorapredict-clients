import { BookOpen, CalendarCheck, ChartColumn, ClipboardList, Clock, FileCheck2, NotebookPen, Stamp, Table2 } from 'lucide-react-native'
import type { ModuleSection } from '@/navigation/types'

/** Sections of module C (DOC-UXD-02, sections 5 and 9). Module C owns this folder and adds its screens here. */
export const moduleCSections: readonly ModuleSection[] = [
  { id: 'classrooms', icon: BookOpen },
  { id: 'attendance', icon: CalendarCheck },
  { id: 'grades', icon: NotebookPen },
  { id: 'my-grades', icon: Table2 },
  { id: 'tardiness', icon: Clock },
  { id: 'justifications', icon: FileCheck2 },
  { id: 'dashboard', icon: ChartColumn },
  { id: 'approvals', icon: Stamp },
  { id: 'reports', icon: ClipboardList },
]
