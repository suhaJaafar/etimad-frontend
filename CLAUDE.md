
# Etimad dashboard
Staff dashboard for the Laravel API in ../etimad-backend (read only, never edit it).
- API reference: ../etimad-backend/README.md. Open only the one Resource or Request file you need for exact fields. Do not scan the backend.
- Staff only: /api/admin, with a JWT Bearer token (60 minutes, no refresh). On 401, go to /login.
- Hide pages and buttons using GET /admin/me/permissions.
- Arabic, RTL. TypeScript, Tailwind, App Router.
- One API client in lib/api.ts. Show 422 errors under their fields.
- Build only what I ask for. No extra packages without asking. Keep replies short.
