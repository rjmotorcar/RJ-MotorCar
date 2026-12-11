# AGENTS.md — Guidance & Rules for AI Agents

> **Project**: **RJ Motorbike and Car Rental** (Bohol, Philippines)  
> **Scope**: Customer-friendly public rental & tour showcase, Google-authenticated client booking portal, and zero-hardcode admin/staff/driver/financial management system.

---

## 1. Absolute Golden Rules (Zero Exceptions)

1. **NEVER Run `git commit` or `git push`**:
   - The user commits and pushes manually to GitHub.
   - You may run `git status` or `git diff` to verify changes, but never stage, commit, or push.

2. **Run All Quality Gates Before Marking Work Done**:
   - TypeScript check: `npx tsc -b` (0 errors)
   - Linter: `npm run lint` (0 errors, 0 warnings)
   - Production bundle: `npm run build` (Vite build succeeds cleanly)

3. **Separate `.tsx` File for Every Single Page**:
   - Every route MUST live in its own standalone `.tsx` file under `src/pages/public/`, `src/pages/auth/`, `src/pages/client/`, or `src/pages/admin/` and be lazy-loaded in `src/App.tsx`.
   - Never merge unrelated route views into single files.

4. **Concise Copy & Anti-Slop UI Craft**:
   - **No long descriptions or bloated explanations** in the UI. Keep subtitles to 1 short line, prefer scannable spec chips, tabular prices (`tabular-nums`), and 1–2 line summaries.
   - Follow Material Design 3 tonal surfaces + layered 3D tactile shadows (`--shadow-card`, `--shadow-card-hover`, `--shadow-control`, `--shadow-modal`).
   - Strictly avoid AI-slop tells: no hue-rainbow gradients, no gradient text, no neon glows, no emoji labels in UI chrome, no unrequested filler prose.

5. **Zero-Hardcode Public Control**:
   - Public navigation visibility, home sections, contact numbers, ticker announcements, vehicle rates, tour packages, spots, local foods, discounts, news, and gallery items MUST load from Supabase (`site_settings` + content tables) with clean local fallback constants only when offline/unconfigured.

6. **PostgREST Query Ambiguity Rule**:
   - Never use ambiguous nested PostgREST embeddings on tables with multiple foreign keys to `profiles` or `bookings`. Query in parallel via `Promise.all` and join in memory, or specify explicit FK constraint names (`!fk_name`).

7. **Money & Timezone Standards**:
   - Store all currency amounts as integer **centavos** (`*_centavos`, `amount_centavos`) in Postgres; format display as Philippine Peso (`₱`).
   - Format all booking dates/times in `Asia/Manila` (`UTC+8`).

8. **Legacy Reference Files Policy**:
   - Existing legacy files (`_legacy/` containing `TRAVEL GUIDE 2.0.html`, `Tours.html`, `Spots to Visit.html`, `Local Foods.html`, `Location.html`, `Plan your Visit.html`, `script.js`, `style.css`, `details.docx`, and original `images/`) are archived in `_legacy/` (gitignored) strictly as reference.
   - Delete `_legacy/` manually whenever ready for final deployment.

---

## 2. Fast Project Cheat Sheet

| Key | Value |
|---|---|
| **Business Name** | **RJ Motorbike and Car Rental** |
| **Primary Contact** | Samantha Jane R. Vallejo |
| **Location / Hubs** | Cabayugan, Calape, Bohol & Manga, Tagbilaran City, Bohol |
| **Booking Hotlines** | `09104654622`, `090548049070` (WhatsApp/SMS: `+63 910 465 4622`) |
| **Other Numbers** | `09703695668`, `09171638283`, `09090550985` |
| **Email** | `vallejosamantha14@gmail.com` |
| **Tech Stack** | React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, Framer Motion, Lucide React, `@supabase/supabase-js` |
| **Auth** | Google OAuth Sign-In (`client` self-signup); RBAC roles: `superadmin`, `owner`, `admin`, `staff`, `driver`, `client` |
| **Deployment** | Render Static Web Service (`render.yaml`) + GitHub + Supabase |
| **Target Viewports** | Mobile (`320px–767px` + Floating Bottom Nav), Tablet (`768px–1023px`), Desktop (`1024px+`) |

---

## 3. Roles & Permissions Summary

| Role | Capabilities |
|---|---|
| **Public (Guest)** | Browse home, vehicles, tours, rate calculator, gallery, spots, local foods, deals/news, location/contact. Redirected to Google Sign-In (`?next=`) when attempting to rent or avail a package. |
| **Client (`client`)** | Google Sign-In required. Rent vehicles (self-drive or with-driver), avail tours, apply promos, view booking history & status, manage profile/driver's license, receive real-time notifications. |
| **Driver / Guide (`driver`)** | View assigned trips, pickup details, client contact, itinerary stops, and update trip status (`ongoing` / `completed`). |
| **Staff (`staff`)** | Log walk-in, call, email, and WhatsApp bookings; view & confirm schedules; record booking payments; manage gallery/spots/news posts. |
| **Admin (`admin`)** | Full operations: approve/assign bookings, fleet & tour CRUD, promos/news/gallery/spots/foods CMS, payment & expense recording. |
| **Owner (`owner`)** | Full operations + full financial dashboard (revenue, expenses, net profit, exports) and staff/driver/admin user management. |
| **Superadmin (`superadmin`)** | Master control: all Owner capabilities + user/role CRUD (including Owner/Admin promotion with self-lockout guard), public view section toggles, site settings, audit logs, destructive actions. |

---

## 4. Installed Project Skills (`.agents/skills/`)

Always consult relevant installed skills before implementing UI, motion, CSS, or Supabase work:
- **UI & Design**: `material-3`, `frontend-design`, `unslop`, `21st-ui-build`, `21st-ui-explore`, `21st-ui-review`, `21st-registry`, `21st-design-sync`, `tailwind-v4-shadcn`, `web-design-guidelines`, `a11y-debugging`
- **Web Platform & Motion**: `modern-web-guidance`, `motion`, `framer-motion-animator`, `vercel-react-best-practices`
- **Database**: `supabase-postgres-best-practices`, `supabase` (global)
