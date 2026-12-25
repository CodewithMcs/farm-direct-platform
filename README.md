# FarmDirect

A farmer-to-consumer marketplace for customers, business buyers, farmers and admins.

**Status:** the frontend works as a demo with built-in sample data. The backend (Node.js, Express, Sequelize, PostgreSQL) has not been built yet. Farms, people, reviews and payments in the demo are made up, and no real payment is taken.

## Run it

Needs Node.js 22 or later.

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Checks types and builds to `dist/` |
| `npm test` | Tests logins, permissions, stock, price agreements and feedback rules |

## Demo accounts

These work only when `VITE_APP_MODE=demo`. A build made with `VITE_APP_MODE=api` does not contain them.

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@farmdirect.demo | Admin@123 |
| Farmer | farmer@farmdirect.demo | Farmer@123 |
| Customer | customer@farmdirect.demo | Customer@123 |
| Business buyer | business@farmdirect.demo | Business@123 |

Demo changes are saved in the visitor's own browser. To see an order as both the customer and the farmer, use the same browser. Clear the site's data to start again.

## Frontend structure

```text
frontend/src/
  pages/        one file or folder per area
  layouts/      shop frame and dashboard frame
  components/   shared design system, charts, illustrations
  hooks/        session, cart, toasts, React Query hooks
  schemas/      Zod form validation
  services/
    contracts.ts   interfaces that pages depend on
    mock/          demo data and rules
    api/           HTTP version for the backend
  types/        domain types (money is integer paise)
```

## Connect the backend later

1. Build the endpoints listed in `frontend/src/services/api/index.ts`. Each returns `{ success, data, message }`, and the session is an httpOnly cookie.
2. Set `VITE_APP_MODE=api` and `VITE_API_BASE_URL=https://your-backend-domain.com/api/v1`, then rebuild.

No page needs to change. The rules in `services/mock` and its tests describe what the backend must enforce.

## Deploy

Vercel, with `frontend` as the root directory. `frontend/vercel.json` holds the build settings and the fallback that makes nested pages work on refresh.
