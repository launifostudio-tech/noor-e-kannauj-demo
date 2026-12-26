# Noor-e-Kannauj — Artisanal Ittar Storefront

A fully dynamic, zero-dependency luxury e-commerce website for selling artisanal, alcohol-free ittars (attar perfume oils). Built with semantic HTML5, modern responsive CSS, classic global JavaScript modules (no CORS issues even on `file://`), and a reactive `localStorage`-persisted state store.

## How to Run
Simply double-click **`index.html`** in any modern browser (Chrome, Edge, Safari, Firefox), or serve the folder with any static server (e.g., VS Code Live Server, `npx serve`, or `python -m http.server`).

## Dynamic Features Included
- **Live Catalog & Multi-Filter Engine**: Search by name, origin, or note; filter by scent family, intensity, occasion, and max price slider; sort by featured, price, rating, or longevity; clear individual active chips.
- **Dynamic Variants & Currency Switcher**: Switch between **INR ₹**, **USD $**, **AED د.إ**, and **GBP £** with instant site-wide conversion. Select `3 ml`, `6 ml`, `12 ml`, or `24 ml` volumes and applicator vessels (`Brass Dipstick`, `Crystal Roll-On`, `Carved Attar-Daan`) with live price-per-ml calculations.
- **The Apothecary Lab (Custom Blend Studio)**: Blend your own custom ittar using Base Oils, Heart Absolutes, Top Notes, Concentration, and Bottle Size. Features mathematical RGB liquid color blending inside a live crystal flacon SVG preview, custom engraving text on the bottle label, dynamic longevity/sillage/projection meters, and direct add-to-bag.
- **Signature Scent Finder Quiz**: 4-step interactive consultation scoring catalog oils by mood, occasion, intensity, and climate with compatibility percentages and one-click add-to-bag.
- **Royal Discovery Vault Spotlight**: Interactive 6-vial selector previewing each miniature flacon's note profile.
- **Shopping Bag Drawer**: Free-shipping progress meter, quantity stepper, custom blend recipe badges, silk ribbon gift wrap toggle + handwritten message, working promo codes, live GST & subtotal calculation.
  - **Built-in Promo Codes**: `NOOR15` (15% off above ₹1,500), `ROYAL10` (10% off), `WELCOME10` (10% off), `FESTIVE500` (₹500 off above ₹3,500).
- **Wishlist Drawer**: Save/remove creations and move directly into the bag.
- **Express Checkout & Printable Receipt**: Address validation, payment selection (`UPI`, `Card`, `Cash on Delivery`), unique Order ID generation, automatic vault inventory deduction, and printable invoice receipt.
- **Order Tracking & History**: Search saved orders by ID or patron name with a visual 4-stage shipping timeline (`Placed → Bottling → Shipped → Delivered`).
- **Live Patron Reviews**: Star rating filter bars, helpful voting, and a Write-a-Review form that updates product ratings immediately.
- **Store Manager (Admin) Console**: Accessible via the **Admin** button in the header/footer — includes Overview KPIs + SVG Vault Stock Chart, full Product Inventory CRUD (Add/Edit/Delete/Stock/Image Picker), Order Status Updater, Promo Code Manager, Subscriber Ledger, JSON Backup Export, and Demo Data Reset.

## Project Structure
```text
noor-e-kannauj/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── data.js       # Seed catalog, blend notes, promos, reviews & currencies
│   ├── store.js      # Reactive pub/sub state store backed by localStorage
│   ├── admin.js      # Full Store Manager console (CRUD & analytics)
│   └── app.js        # Storefront UI, blender, quiz, cart, checkout & orders
└── assets/
    └── images/       # Bespoke studio photography + heritage SVG illustrations
```
