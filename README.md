# Nupur Invoice Studio

A production-ready invoice generation application for **Nupur Bagchi Saha (Sholapith)** — a handcrafted Sholapith business.

## Tech Stack

- **Framework**: Next.js 16 (App Router) + TypeScript
- **Styling**: Tailwind CSS v4
- **Database**: MongoDB Atlas + Mongoose
- **Authentication**: NextAuth.js (simple owner-only)
- **Image Storage**: Cloudinary
- **Icons**: Lucide React
- **Forms**: React Hook Form + Zod

## Features

- 📊 Dashboard with real-time stats
- 🧾 Create, edit, view and delete invoices
- 📦 Product library with image uploads
- 🖨️ Print/PDF-ready invoice template
- 💰 Automatic calculations (subtotal, advance, remaining due)
- 📸 Optional product images in invoices
- 🔐 Owner-only authentication
- 📱 Fully responsive

## Setup

### 1. Clone & Install

```bash
npm install
```

### 2. Environment Variables

Copy `.env.example` to `.env.local` and fill in:

```bash
cp .env.example .env.local
```

Required variables:
- `MONGODB_URI` — MongoDB Atlas connection string
- `NEXTAUTH_SECRET` — Random secret for NextAuth (generate with `openssl rand -base64 32`)
- `NEXTAUTH_URL` — Your app URL
- `ADMIN_USERNAME` — Login username (e.g. `admin`)
- `ADMIN_PASSWORD` — Login password
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — From Cloudinary dashboard

### 3. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 4. Login

Use the `ADMIN_USERNAME` and `ADMIN_PASSWORD` you set in `.env.local`.

## Deployment on Vercel

1. Push to GitHub
2. Connect to Vercel
3. Add all environment variables in Vercel dashboard
4. Deploy!

## Project Structure

```
app/
  (dashboard)/        # Protected dashboard routes
    page.tsx          # Dashboard
    invoices/         # Invoice management
    products/         # Product library
    settings/         # Business settings
  api/                # Route handlers
  login/              # Login page
components/
  dashboard/          # Dashboard components
  invoices/           # Invoice editor, viewer, list
  layout/             # Sidebar, header
  products/           # Product library
  settings/           # Settings form
lib/
  mongodb.ts          # DB connection
  auth.ts             # NextAuth config
  cloudinary.ts       # Image upload
  utils.ts            # Helpers
  validations.ts      # Zod schemas
models/
  BusinessSettings.ts
  Invoice.ts
  InvoiceCounter.ts
  Product.ts
```

## Color Palette

| Color | Hex |
|-------|-----|
| Royal Blue | `#17396B` |
| Champagne Ivory | `#F8F4EB` |
| Antique Gold | `#C6A15B` |
| Charcoal | `#252525` |
