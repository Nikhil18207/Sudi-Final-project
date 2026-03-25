# Sea Sentinel - Requirements & Dependencies

## System Requirements

| Requirement | Minimum Version |
|-------------|-----------------|
| Node.js | v18.0.0+ |
| npm | v9.0.0+ |
| Git | v2.30.0+ |

## Tech Stack

### Frontend Framework
- **React** v18.3.1 - UI library
- **TypeScript** v5.8.3 - Type safety
- **Vite** v5.4.19 - Build tool & dev server

### UI Components
- **shadcn/ui** - Component library (built on Radix UI)
- **Tailwind CSS** v3.4.17 - Utility-first CSS
- **Lucide React** v0.462.0 - Icons

### Data Visualization
- **Recharts** v2.15.4 - Charts and graphs
- **React Leaflet** v5.0.0 - Interactive maps
- **Leaflet** v1.9.4 - Map library

### State & Forms
- **React Hook Form** v7.61.1 - Form handling
- **Zod** v3.25.76 - Schema validation
- **TanStack React Query** v5.83.0 - Server state management

### Routing
- **React Router DOM** v6.30.1 - Client-side routing

### Testing
- **Vitest** v3.2.4 - Test runner
- **Testing Library** v16.0.0 - React testing utilities
- **jsdom** v20.0.3 - DOM environment for tests

### Utilities
- **date-fns** v3.6.0 - Date manipulation
- **clsx** v2.1.1 - Class name utility
- **tailwind-merge** v2.6.0 - Tailwind class merging

## Browser Support

| Browser | Minimum Version |
|---------|-----------------|
| Chrome | 90+ |
| Firefox | 88+ |
| Safari | 14+ |
| Edge | 90+ |

## Development Dependencies

All development dependencies are listed in `package.json` and will be installed automatically with `npm install`.

## Environment Variables

See `.env.example` for all available configuration options.

| Variable | Description | Required |
|----------|-------------|----------|
| VITE_APP_NAME | Application name | No |
| VITE_MAP_DEFAULT_LAT | Default map latitude | No |
| VITE_MAP_DEFAULT_LNG | Default map longitude | No |
| VITE_MAP_DEFAULT_ZOOM | Default map zoom level | No |
| VITE_ENABLE_MOCK_DATA | Enable mock data mode | No |
