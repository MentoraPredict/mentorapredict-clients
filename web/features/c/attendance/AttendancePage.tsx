import { useWorkspace } from '@/app/workspaceContext'
import { RepresentativeAttendance } from './RepresentativeAttendance'
import { StudentAttendance } from './StudentAttendance'
import { TeacherAttendance } from './TeacherAttendance'

export default function AttendancePage() {
  const { activeRole } = useWorkspace()
  if (activeRole === 'EST') return <StudentAttendance />
  if (activeRole === 'REP') return <RepresentativeAttendance />
  return <TeacherAttendance />
}
