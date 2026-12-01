# Web client

React 19 + Vite workspace for the MentoraPredict browser client.

## Classroom screens

Includes classroom list, overview, members and announcements routes. TanStack Query owns server-state caching and retry. The API adapter uses the Module A browser session via same-origin cookies and does not implement authentication.

## Attendance screens (MPC-426)

The teacher workflow opens a session, reads explicit attendance records, marks student states with optimistic cache updates and rollback, and closes the session with confirmation. The student-facing view must be restricted to the authenticated student's own records by the API. The server owns timestamps.

ATT endpoints documented by the backend: `POST /v1/sesiones`, `GET /v1/sesiones/{sesionId}`, `POST /v1/sesiones/{sesionId}/cierre`, `POST /v1/asistencias`, `GET /v1/sesiones/{sesionId}/asistencias`. AUL members are read from the classroom members endpoint. The backend README does not currently document a list-sessions endpoint or a student-self attendance endpoint; the date-based session lookup and student view need the approved API contract before release. The UI currently flags the date-based session request as provisional.

AUL's REST OpenAPI contract is not yet published in `mentorapredict-services/dev`; align route paths and DTOs with MPC-421 before production release.
