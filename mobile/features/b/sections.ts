import { CalendarDays, CircleQuestionMark, FileCheck2, FolderOpen, GraduationCap, Inbox, MessageSquare, ScrollText, Send, UsersRound } from 'lucide-react-native'
import type { ModuleSection } from '@/navigation/types'

/** Sections of module B (DOC-UXD-02, sections 5 and 9). Module B owns this folder and adds its screens here. */
export const moduleBSections: readonly ModuleSection[] = [
  { id: 'enrollment', icon: GraduationCap },
  { id: 'documents', icon: FileCheck2 },
  { id: 'family', icon: UsersRound },
  { id: 'report-card', icon: ScrollText },
  { id: 'announcements', icon: Send },
  { id: 'messages', icon: MessageSquare },
  { id: 'notices', icon: MessageSquare },
  { id: 'ask-help', icon: CircleQuestionMark },
  { id: 'inbox', icon: Inbox },
  { id: 'cases', icon: FolderOpen },
  { id: 'agenda', icon: CalendarDays },
  { id: 'referrals', icon: Send },
]
