# PashuCare: A Smart Multilingual Livestock Healthcare and Veterinary Assistance Platform

PashuCare is a production-grade, responsive agritech and veterinary healthcare web application built with **Next.js (App Router)**, **Tailwind CSS**, **Lucide Icons**, and **Firebase (Authentication, Firestore, Storage)** with a built-in `localStorage` demo persistence layer so every module works out of the box.

---

## Features & All 10 Modules

### Dual-Role Portals & Multilingual UX
- **4-Language i18n (`EN | தமிழ் | తెలుగు | हिन्दी`):** Persistent header language switcher backed by `src/locales/{en,ta,te,hi}.json` with authentic regional agricultural and veterinary terminology (`காய்ச்சல்`, `கோமாரி நோய்`, `மடி வீக்கம்`, etc.) and Google Fonts (`Inter`, `Noto Sans Tamil`, `Noto Sans Telugu`, `Noto Sans Devanagari`).
- **Farmer Portal & Veterinarian Portal:** 1-click demo role switcher and Firebase Authentication support.
- **Seeded Regional Dataset & Reset Control:** Launches with 3 farmers, 6 animals (`Buffalo`, `Cow`, `Goat`, `Sheep`), medical logs, triage cases, home visits, pharmacy orders, 5 clinics, and 6 categorized educational videos — plus a footer **Reset Demo Data** button.

### Modules 1–10
1. **Module 1 — Farmer Registration:** Register farmers with Name, Village, District, Mobile Phone, and Preferred Language, and switch active farmer profiles.
2. **Module 2 — Animal Health Records & QR Health Card:** Add/view livestock profiles (`Buffalo`, `Cow`, `Goat`, `Sheep`) with Breed, Age, Weight, Ear-Tag ID, Vaccination History, Previous Diseases, and a printable scannable **QR Code** (`qrcode.react`) on every Animal Health Card.
3. **Module 3 — Online Consultation (`Farmer <-> Veterinarian`):** Submit consultations linked to an animal (with optional photo & video clip preview), view incoming cases in the Veterinarian Triage Queue, inspect the animal's QR card and media, and converse via a threaded reply box.
4. **Module 4 — AI Disease Prediction (`/symptom-checker` & `/api/ai-triage`):** Interactive AI Symptom Checker with animal auto-load, 6 toggleable veterinary symptoms, optional photo upload, Gemini API multimodal integration (with deterministic rule-based fallback), urgency badge (`Routine` / `Consult Vet Soon` / `Emergency`), top 2–3 possible conditions, non-dismissible disclaimer banner, and 1-click **Escalate to Online Consultation**.
5. **Module 5 — Prescribed Medicine Ordering (Simulated Pharmacy Workflow):** Veterinarians attach Digital Prescriptions (`Rx`) with price (`₹`); farmers add medicines to a cart with 1 click, choose Cash on Delivery or Village Collection, and track order status (`Prescribed` → `Packed at Vet Pharmacy` → `Out for Village Delivery` → `Delivered`).
6. **Module 6 — Home Visit Booking:** Farmers request veterinary home visits with preferred date, time slot, village/landmark, and reason; veterinarians can **Accept**, **Reschedule**, or **Mark Completed** in real time.
7. **Module 7 — Auto-Calculated Vaccination & Breeding Reminder Engine:** Automatically calculates FMD (6-month), HS/BQ (annual), Deworming (3-month), AI 21-day Heat Cycle, and 60–90 days post-AI Pregnancy Check reminders, color-coded **Overdue** (Crimson), **Due This Week** (Amber), and **Upcoming** (Emerald), with 1-click **Mark Completed** recalculation.
8. **Module 8 — Nearby Veterinary Centers (Interactive Map):** Interactive regional facility pin map + toggleable OpenStreetMap embed with 5 regional clinics (including 24x7 emergency polyclinics and 1962 mobile vet units), distance (`km`), services, and 1-click **Call Clinic** / **Get Directions**.
9. **Module 9 — Emergency SOS (1-Tap Critical Alert):** Fast 1-tap SOS modal supporting registered animals or `Unknown / Urgent`, 4 emergency types (`Animal Collapsed`, `Severe Bleeding`, `Difficulty Calving`, `Snake Bite`), browser GPS capture with village-coordinate fallback, pulsing Crimson `SOS` queue alert in the Veterinarian Portal, live ETA confirmation, and tailored emergency first-aid steps.
10. **Module 10 — Farmer Education (Categorized Video Hub):** Filterable video hub (`Dairy Farming`, `Goat Care`, `Sheep Diseases`, `Buffalo Nutrition`) with language badges, duration, key takeaways, and embedded YouTube tutorial player.

---

## Tech Stack
- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4, Lucide React Icons
- **QR Generation:** `qrcode.react`
- **Backend / Auth (Optional Live Cloud):** Firebase Auth, Cloud Firestore, Firebase Storage
- **AI Triage (Optional Live LLM):** Google Gemini API (`gemini-2.5-flash`) with built-in clinical rule-based fallback

---

## Setup & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables (optional):**
   Copy `.env.local.example` to `.env.local` and fill in `GEMINI_API_KEY` and `NEXT_PUBLIC_FIREBASE_*` if you want live Gemini AI and Firebase cloud persistence. Without `.env.local`, PashuCare runs in full local-persistence demo mode automatically.

3. **Run development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Verify lint, typecheck, and production build:**
   ```bash
   npm run lint
   npx tsc --noEmit
   npm run build
   ```
