# Web client

React 19 + Vite workspace for the MentoraPredict browser client.

## Classroom screens

Includes classroom list, overview, members and announcements routes. TanStack Query owns server-state caching and retry. The API adapter uses the Module A browser session via same-origin cookies and does not implement authentication.

**Integration prerequisite:** AUL's REST OpenAPI contract is not yet published in `mentorapredict-services/dev`. The adapter currently assumes `/classrooms`, `/{id}`, `/{id}/members` and `/{id}/announcements` under `VITE_AUL_API_URL` (default `/api/aul`). Align these provisional paths and response shapes with the approved MPC-421 contract before production release. Access control must be enforced by AUL using the Module A session.
