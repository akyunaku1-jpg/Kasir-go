# Kasir Go - Cafe POS Web Application

A cozy, warm Point of Sale web application for cafes. Built with Next.js, Tailwind CSS, and Zustand.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or later
- npm (included with Node.js)

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

## Features

- Splash screen with onboarding
- Login / Register (demo mode, any credentials work)
- Menu browsing with categories and search
- Menu detail with variant selection and quantity
- Cart management with quantity controls
- Payment processing with multiple methods (Cash, Debit, E-Wallet)
- Payment success receipt with print option
- Transaction history with search and date filter
- Reports dashboard with stats and CSV export
- Profile page with account info and stats
- Mobile-first responsive design
- Persistent state (cart, auth, transactions via localStorage)

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS
- **State**: Zustand with persist middleware
- **Icons**: Lucide React
- **Font**: Nunito (Google Fonts via next/font)
- **Language**: TypeScript

## Color Palette

| Role       | Color   | Hex       |
|------------|---------|-----------|
| Primary    | Teal    | `#4A9B8E` |
| Secondary  | Cream   | `#F5F1E8` |
| Accent     | Terracotta | `#C97C5D` |
| Background | Ivory   | `#FAF8F3` |
| Text       | Charcoal | `#2D3436` |
| Success    | Sage    | `#7FB069` |
