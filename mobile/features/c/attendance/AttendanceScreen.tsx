import { useSession } from '@/workspace/SessionContext'
import { RepresentativeAttendance } from './RepresentativeAttendance'
import { StudentAttendance } from './StudentAttendance'
import { TeacherAttendance } from './TeacherAttendance'

/** The attendance section of every role, always read-only on a phone. */
export function AttendanceScreen() {
  const { role } = useSession()
  if (role === 'EST') return <StudentAttendance />
  if (role === 'REP') return <RepresentativeAttendance />
  return <TeacherAttendance />
}
