# Etimad frontend
One Next.js project for the Laravel API in ../etimad-backend (read only, never edit it).
- Staff dashboard: pages under /admin (app/admin), API /api/admin, sign-in at /admin/login. On 401, go to /admin/login.
- Applicant side (not built yet): pages under /, API /api/user, sign-in at /login. On 401, go to /login.
- The two sign-ins are separate: each keeps its own token in the browser (staff: etimad.admin.*). Never send one side's token to the other's API.
- API reference: ../etimad-backend/README.md. Open only the one Resource or Request file you need for exact fields. Do not scan the backend.
- JWT Bearer token (60 minutes, no refresh).
- In the dashboard, hide pages and buttons using GET /admin/me/permissions.
- Arabic, RTL. TypeScript, Tailwind, App Router.
- API clients live in lib/ (staff: lib/api.ts). Show 422 errors under their fields.
- Build only what I ask for. No extra packages without asking. Keep replies short.
