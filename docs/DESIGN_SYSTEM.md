# RJ Motorbike and Car Rental — Design System (Material Design 3 + Tactile 3D Craft)

> **Design Direction**: *"Bohol Coastal Motoring"* — Material Design 3 tonal hierarchy fused with crisp 3D multi-stage elevation shadows, frosted floating mobile navigation, and zero-slop restraint.

---

## 1. Anti-Slop & Copywriting Rules

Grounded in `unslop`, `frontend-design`, and `web-design-guidelines`:
- **No Long Prose**: Every card uses spec badges, tabular rates (`tabular-nums`), and 1–2 line summaries. Page headers have at most 1 short subtitle line.
- **No Visual Slop**:
  - No rainbow hue gradients, no gradient text, no neon glows, no glossy background blobs.
  - No emojis in UI chrome, buttons, navigation tabs, or labels (`lucide-react` icons only at consistent `18px–22px` stroke weight).
  - No exclamation marks in standard UI copy or greeting headlines.
- **Consistent 4px Spacing Scale**: All padding, gaps, and radii strictly sit on the `4px / 8px` grid (`8, 12, 16, 20, 24, 32, 48px`).

---

## 2. Color Tokens (Material Design 3 Tonal Palette)

| M3 Token | CSS Variable | Hex | Role |
|---|---|---|---|
| **Primary** | `--md-primary` | `#0F2942` | Deep Ocean Navy — primary headings, active rails, primary dark surfaces |
| **On Primary** | `--md-on-primary` | `#FFFFFF` | Text/icons on primary surfaces |
| **Primary Container** | `--md-primary-container` | `#D6E4F2` | Tonal chips, selected filter pills, active M3 indicators |
| **On Primary Container** | `--md-on-primary-container` | `#0B1F33` | High-contrast label inside primary containers |
| **Secondary** | `--md-secondary` | `#0D9488` | Lagoon Teal — primary interactive actions, booking CTAs, confirmed badges |
| **Secondary Container** | `--md-secondary-container` | `#CCFBF1` | Teal tonal cards, availability badges |
| **Tertiary** | `--md-tertiary` | `#B8860B` / `#D4AF37` | Bohol Sun Gold — promo highlights, VIP/featured tags, rating accents |
| **Tertiary Container** | `--md-tertiary-container` | `#FEF3C7` | Pending/promo container pills |
| **Surface** | `--md-surface` | `#F6F8FA` | Base canvas (tinted cool coastal alabaster) |
| **Surface Container Low** | `--md-surface-low` | `#FFFFFF` | Elevated cards, inputs, modals |
| **Surface Container High** | `--md-surface-high` | `#EAEFF4` | Table headers, calculator trays, inactive pills |
| **Outline Variant** | `--md-outline-variant` | `#D5DFE8` | Hairline 1px borders |
| **On Surface / Muted** | `--md-on-surface` / `--md-muted` | `#12202E` / `#4E6073` | Primary ink and secondary metadata (WCAG AA compliant) |

---

## 3. Typography

- **Display / Headings**: `'Plus Jakarta Sans', system-ui, sans-serif` (weights `600–700`, tight tracking `-0.02em`, `text-wrap: balance`).
- **Editorial Accent (Hero / Package Titles)**: `'Fraunces', Georgia, serif` (weight `500–600`, selective use only).
- **Body / UI / Tables**: `'Plus Jakarta Sans', system-ui, sans-serif` (weights `400–600`, `16px` minimum on form inputs to prevent iOS auto-zoom).
- **Numbers & Prices**: `font-variant-numeric: tabular-nums;` on all `₱` rates, capacities, dates, and financial columns.

---

## 4. 3D Depth, Multi-Stage Shadows & M3 Shape System

Carried over from *Suroy Guindulman* & *DentalClinic* with calibrated coastal-navy + gold-tinted ambient depth:

```css
:root {
  --ease-spring: cubic-bezier(0.22, 1, 0.36, 1);

  /* Resting M3 Elevated Card (3-layer shadow + top specular highlight) */
  --shadow-card:
    0 1px 2px rgba(15, 41, 66, 0.06),
    0 10px 24px -8px rgba(15, 41, 66, 0.12),
    0 20px 40px -20px rgba(13, 148, 136, 0.14),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);

  /* Hover 3D Pop-Up Elevation */
  --shadow-card-hover:
    0 4px 10px rgba(15, 41, 66, 0.1),
    0 18px 36px -10px rgba(15, 41, 66, 0.2),
    0 28px 56px -18px rgba(212, 175, 55, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.98);

  /* Tactile Interactive Control / FAB / Pill */
  --shadow-control:
    0 1px 2px rgba(15, 41, 66, 0.08),
    0 8px 16px -6px rgba(13, 148, 136, 0.24),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);

  /* Modal / Dialog Deep Layer */
  --shadow-modal:
    0 24px 56px -12px rgba(11, 31, 51, 0.36),
    0 0 0 1px rgba(255, 255, 255, 0.24);
}
```

### 3D Interactive Card Physics
- **`.floating-card`**: Frosted M3 surface (`rgba(255, 255, 255, 0.92)`, `backdrop-filter: blur(14px)`), `border-radius: 20px` (nested inner media `12px`, `20px = 12px + 8px` padding rule), `--shadow-card`.
- **`.floating-card-interactive`**: On pointer hover, lifts `translateY(-5px) scale(1.008)` with optional subtle GPU 3D perspective tilt (`perspective(900px) rotateX/Y` capped at `±3deg` on desktop media cards only, disabled under `prefers-reduced-motion`). On press (`:active`), dampens to `translateY(-1px) scale(0.992)`.
- **`.floating-control`**: Tactile buttons & M3 pill chips with spring lift on hover and crisp press feedback.

---

## 5. Motion Standards (`framer-motion` / `motion`)

- **Default Spring**: `{ type: 'spring', stiffness: 360, damping: 28 }`.
- **Page Transitions**: `AnimatedOutlet` wraps route transitions with subtle GPU-only opacity + `16px` slide on mobile viewports (`prefers-reduced-motion` falls back to instant swap).
- **Shared Layout Pills**: Floating bottom nav and filter tab bars use Framer Motion `layoutId` for smooth M3 active indicator pill glides.
- **Scroll Reveals**: `whileInView` with `viewport={{ once: true, amount: 0.15 }}` and staggered `0.05s` child reveals—never looping or bouncing indefinitely.

---

## 6. Responsive Layout & Floating Bottom Navigation

| Viewport | Breakpoint | Layout & Navigation Pattern |
|---|---|---|
| **Mobile** | `320px–767px` | Single-column cards, `44px×44px` minimum tap targets, `pb-28` bottom clearance, **Floating Bottom Navigation Island** (`FloatingMobileNav.tsx`) |
| **Tablet** | `768px–1023px` | 2-column responsive grids, compact top header + **Floating Bottom Navigation Island** (`FloatingMobileNav.tsx`) |
| **Desktop** | `1024px+` | **Public**: Sticky frosted top bar (`max-w-7xl`). **Client & Admin Portals**: Persistent collapsible M3 left Navigation Rail (`240px` expanded / `76px` collapsed) + top status bar with notification bell |

### Floating Bottom Navigation (`FloatingMobileNav.tsx`)
Modeled directly on `DentalClinic/MobileBottomNav.jsx` and `Suroy Guindulman/FloatingMobileNav.tsx`:
- Fixed frosted pill island (`bottom: calc(12px + env(safe-area-inset-bottom, 0px))`) with horizontal snap-scroll (`scrollbar-width: none`) and auto-scroll-into-view on route change (`useLocation()`).
- Distinct tab sets per portal:
  - **Public**: `Home`, `Vehicles`, `Tours`, `Gallery`, `Deals`, `Location`, `Account / Sign In`.
  - **Client**: `Overview`, `Book`, `My Bookings`, `Alerts`, `Profile`, `Explore Site`.
  - **Admin / Staff / Driver**: Role-filtered tabs (`Dashboard`, `Bookings`, `Walk-In`, `Fleet`, `Tours`, `Finances`, `Settings`).
