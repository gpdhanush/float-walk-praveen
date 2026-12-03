# Float Walk Tiruppur Admin

The Float Walk admin app is a responsive billing and retail-management frontend for managing invoices, customers, products, expenses, and reports. The frontend is built with React, TypeScript, Vite, Tailwind CSS, and shadcn/ui. Its API is provided by the Node.js service in [`backend/`](./backend/).

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MySQL for local use of the backend

## Frontend setup

```sh
git clone https://github.com/gpdhanush/stylestep-billing.git
cd stylestep-billing
npm install
```

Create a local `.env.local` file in the project root:

```env
VITE_API_URL=http://localhost:3001/api
VITE_ASSET_URL=http://localhost:3001
```

These `VITE_` variables are included in the client bundle. Do not put secrets in them.

Start the Vite development server:

```sh
npm run dev
```

The app is available at [http://localhost:8080](http://localhost:8080). Start the backend separately; see [`backend/README.md`](./backend/README.md) for database configuration, migrations, and API setup.

## Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the frontend development server |
| `npm run build` | Create the optimized production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the frontend Vitest suite |

## SEO, PWA, and performance

This is an administrative application, not a public marketing site. Its document metadata is descriptive for browser previews, while `noindex` prevents private admin routes from appearing in search results.

The PWA manifest uses the lightweight SVG app and maskable icons in `public/`. The large legacy `favicon.svg` is excluded from the service-worker precache. Production builds use Vite’s minification and code splitting; run `npm run build` to generate the installable app assets and service worker.

## Project layout

```text
src/       React application, pages, shared components, and stores
public/    Static app assets and PWA icons
backend/   Node.js API and database setup
```

## Repository

[gpdhanush/stylestep-billing](https://github.com/gpdhanush/stylestep-billing)
