# RJ Motorbike and Car Rental — Product & Domain Specification

> **Business**: RJ Motorbike and Car Rental (Bohol, Philippines)  
> **Primary Contact**: Samantha Jane R. Vallejo  
> **Address**: Cabayugan, Calape, Bohol & Manga, Tagbilaran City, Bohol  
> **Hotlines**: `09104654622` / `090548049070` • Other: `09703695668`, `09171638283`, `09090550985`  
> **Email**: `vallejosamantha14@gmail.com` • **Facebook**: Bojol Wheels Tours and Car Rental

---

## 1. Core Business Scope

RJ Motorbike and Car Rental operates two intertwined lines of business across Bohol:
1. **Vehicle Rentals** (Daily Self-Drive & With-Driver transport across Cars, SUV/MPV, Vans, and Motorbikes).
2. **Private Tour Packages** (Day tours, Island Hopping, and specialty experiences with driver-guide/photographer, fuel, and pick-up/drop-off).

All rates, vehicles, tours, add-ons, spots, local food guides, promos, news, gallery photos, and public section toggles are stored in Supabase and controlled from Admin Settings—zero hardcoded adjustments required after launch.

---

## 2. Fleet & Rental Rules (Seed Baseline from `details.docx`)

| Vehicle | Category | Capacity | Daily Rate (PHP) | Rental Modes |
|---|---|---|---|---|
| **Toyota Vios** | Sedan | 1–4 pax | `₱1,500 / day` | Self-Drive & With-Driver |
| **Toyota Veloz** | MPV / SUV | 1–6 pax | `₱2,000 / day` | Self-Drive & With-Driver |
| **Nissan Urvan NV350 Premium High Roof** | Van | 15-seater | `₱3,000 / day` | Self-Drive & With-Driver |
| **Honda ADV160** | Motorbike | 1–2 riders | `₱800 / day` | Self-Drive Only |
| **Honda Click** | Motorbike | 1–2 riders | `₱500 / day` | Self-Drive Only |

### Fleet Rules
- **Cars/MPV/Van**: Support both **Self-Drive** (requires valid driver's license upload & optional security deposit configured in Admin Settings) and **With-Driver** (includes driver + optional fuel/driver-fee surcharge configured per vehicle).
- **Motorbikes**: **Self-Drive only** (driver's license required).
- **Availability**: Date-range overlap protection prevents double-booking the same physical vehicle unit across online and walk-in/call/email bookings. Units can also be marked `maintenance` or `inactive` by admins.

---

## 3. Tour Packages (Seed Baseline from `details.docx` & Legacy Reference)

All packages below are seeded into Supabase and remain fully editable in Admin Tours CMS:

1. **Bohol Countryside Tour**
   - *Stops*: Blood Compact, Baclayon Church, Butterfly & Python Sanctuary, ShipHaus, Man-Made Forest, Tarsier Sanctuary, Chocolate Hills.
   - *Optional Activities / Upgrades*: Loboc Floating Lunch Buffet Resto, ATV Ride (Chocolate Hillsides), Loboc Eco-Adventure Park (two-way zipline & cable car), Sikatuna Mirror of the World (additional transport fee).
   - *Rates*: `1–4 pax` (Sedan) `₱2,500` | `1–6 pax` (MPV) `₱3,000` | `1–15 pax` (Van) `₱4,500`.

2. **Bohol Island Hopping**
   - *Stops*: Dolphin Watching, Balicasag Island, Virgin Island, Fish Sanctuary, Turtle Watching.
   - *Inclusions*: Private Boat, Boat Guide, Life Vests, Environmental Fees, Snorkeling Gears, Transport Service (pick-up/drop-off).
   - *Tiers & Optional Add-ons (Editable)*: Private boat tiers (`1–3 pax ₱2,200`, `4–6 pax ₱2,500`, `7–9 pax ₱2,800`, `10–12 pax ₱3,500`, `13–16 pax ₱3,800`) plus optional itemized add-ons (round-trip car transfer `₱1,200`, turtle watching `₱300`, fish feeding `₱300`, paddle boat `₱300`, mask & tube `₱150`, snorkeling shoes `₱150`).

3. **Panglao Tour**
   - *Stops*: Hinagdanan Cave, Bohol Bee Farm, Panglao Church & Bell Tower, Shell Museum, South Farm, Moadto Strip Mall, Oceanica Resort, Dauis Church.
   - *Rates (`details.docx` baseline)*: `1–4 pax` `₱2,200` | `1–6 pax` `₱2,500` | `1–15 pax` `₱3,000` (adjustable in Admin).

4. **Danao Adventure Park**
   - *Activities*: Giant Swing, The Plunge, Suislide, Skyride, Hamster Wheel, Zipbike.
   - *Rates*: `1–4 pax` `₱3,500` | `1–6 pax` `₱4,000` | `1–15 pax` `₱5,500`.

5. **Anda Tour + Candijay Tour**
   - *Stops*: Anda White Beach, Cabagnow Cave Pool, Can-umantad Falls, Cadapdapan Rice Terraces.
   - *Rates (`details.docx` baseline)*: `1–4 pax` `₱4,500` | `1–6 pax` `₱5,000` | `1–15 pax` `₱6,000` (adjustable in Admin).

6. **Alicia – Mabini Tour**
   - *Stops*: Alicia Panoramic Park, Mabini Campsite.
   - *Inclusions*: Driver, fuel, pick-up and drop-off.
   - *Rates*: `1–4 pax` `₱4,500` | `1–6 pax` `₱5,000` | `1–15 pax` `₱6,000`.

7. **Special / Add-On Experiences ("We Also Accept")**
   - **Firefly Watching** & **Napaling Sardines Run** (seeded as bookable tour/add-on items).
   - *Policy Note*: Entrance fees & environmental fees are shouldered by guests unless explicitly marked included.

---

## 4. Public Content Modules (CMS-Driven)

- **Gallery**: Filterable visual showcase (`Vehicles`, `Destinations`, `Island Hopping`, `Boats`, `Customer Moments`) with lightbox preview and WebP compression on upload.
- **Spots to Visit**: Seeded from `Spots to Visit.html` (Chocolate Hills, ATV Ride, Tarsier Sanctuary, Man-Made Forest, Loboc Floating Restaurant, Butterfly & Python, Baclayon Church, Blood Compact, Mirror of the World, plus Anda/Panglao/Danao/Alicia stops). Kept concise (highlight tags + 1–2 line summary + entrance fee badge).
- **Local Foods Guide**: Seeded from `Local Foods.html` (9 stop-by-stop local food tables with estimated price ranges), searchable by stop or price.
- **Deals & Promos**: Active percentage or fixed-peso promo codes (`code`, validity window, min spend, applicable service type, max uses) with one-tap copy & checkout application.
- **News & Updates**: Travel advisories, new fleet arrivals, seasonal tour announcements, weather updates, and ticker banner integration.
- **Zero-Hardcode Public Section Toggles**: Superadmin can toggle visibility of any public page/section (`vehicles`, `tours`, `gallery`, `spots`, `foods`, `deals`, `news`, `ticker`, `video_highlight`) in `AdminSettingsPage.tsx`.

---

## 5. Booking, Authentication & Notification Flows

1. **Public Guest -> Google Sign-In Gate**:
   - Guests can browse everything and use the live tour/rental rate calculator without logging in.
   - Clicking **Rent Vehicle** or **Avail Tour Package** checks auth: if signed out, saves the draft selection in `sessionStorage` and routes to `/login?next=/book`, where **Continue with Google** authenticates via Supabase Google OAuth and returns directly to pre-filled checkout.
2. **Walk-In, Call, Email & WhatsApp Bookings**:
   - `staff`, `admin`, `owner`, `superadmin` can create bookings on behalf of customers via `/admin/walk-in` with explicit `booking_source` (`walk_in`, `call`, `email`, `whatsapp`, `online`).
   - If the customer provides a Google email that matches an existing `profiles` row, the booking links directly to that client's account (triggering their in-app notification too).
3. **Real-Time Notifications**:
   - Submitting a booking (or having a staff member log one for a registered email), confirming, assigning a driver, updating status, or recording a payment inserts rows into `notifications` and pushes real-time updates via Supabase Realtime to both the client's notification bell/feed (`/notifications`) and the management dashboard.

---

## 6. Financial Command Center (`/admin/finances`)

Accessible to `admin` (payment recording + daily summary), `owner`, and `superadmin` (full analytics, expense CRUD, profit reporting):
- **KPI Summary**: Gross Revenue, Collected Payments, Pending Receivables, Security Deposits Held, Operating Expenses, Net Profit (all in integer centavos).
- **Payment Ledger**: Record downpayments, full balances, security deposits, and refunds (`Cash`, `GCash`, `Bank Transfer`, `Card`) linked to bookings.
- **Expense Tracker**: Log fuel, vehicle maintenance/repairs, driver/guide allowances, boat rentals, marketing, and permits.
- **Analytics & Exports**: Revenue breakdown by service (`Vehicles` vs `Tours`), by channel (`Online` vs `Walk-In` vs `Call/Email/WhatsApp`), monthly trend chart, formula-safe CSV export, and printable booking payment receipt.
