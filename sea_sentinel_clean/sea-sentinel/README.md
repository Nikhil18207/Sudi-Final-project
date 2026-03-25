# Sea Sentinel 🌊

A maritime monitoring dashboard for real-time buoy tracking, alert management, and sensor visualization.

![Dashboard Preview](docs/preview.png)

## Features

- **Interactive Map** - Real-time buoy locations with Leaflet maps
- **Alert Management** - Track and respond to maritime alerts
- **Sensor Visualization** - IMU, ultrasonic, and environmental data charts
- **Buoy Monitoring** - Status tracking for all deployed buoys
- **Dark Theme** - Navy/teal design system optimized for monitoring

## Tech Stack

- **React 18** + **TypeScript** - Frontend framework
- **Vite** - Build tool
- **Tailwind CSS** + **shadcn/ui** - Styling & components
- **Recharts** - Data visualization
- **React Leaflet** - Map integration
- **React Query** - State management

## Quick Start

### Prerequisites

- Node.js 18+
- npm 9+

### Installation

```bash
# Clone the repository
git clone https://github.com/Nikhil18207/sea-sentinel.git
cd sea-sentinel

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

The app will be available at `http://localhost:5173`

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run tests |
| `npm run test:watch` | Run tests in watch mode |

## Project Structure

```
sea-sentinel/
├── src/
│   ├── components/
│   │   ├── dashboard/     # Dashboard-specific components
│   │   │   ├── AlertCard.tsx
│   │   │   ├── AlertPanel.tsx
│   │   │   ├── BuoyTable.tsx
│   │   │   ├── Header.tsx
│   │   │   ├── MapPanel.tsx
│   │   │   ├── SensorCharts.tsx
│   │   │   └── Sidebar.tsx
│   │   └── ui/            # Reusable UI components (shadcn/ui)
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Utilities and mock data
│   ├── pages/             # Page components
│   ├── types/             # TypeScript type definitions
│   └── test/              # Test files
├── public/                # Static assets
├── .env.example           # Environment template
├── requirements.md        # Detailed requirements
└── package.json
```

## Environment Variables

Copy `.env.example` to `.env` and configure:

```env
# Application
VITE_APP_NAME=Sea Sentinel

# Map Configuration
VITE_MAP_DEFAULT_LAT=12.9716
VITE_MAP_DEFAULT_LNG=77.5946
VITE_MAP_DEFAULT_ZOOM=10

# Feature Flags
VITE_ENABLE_MOCK_DATA=true
```

See [requirements.md](requirements.md) for full documentation.

## Development

### Code Style

- ESLint for linting
- TypeScript for type safety
- Prettier formatting (recommended)

### Testing

```bash
# Run all tests
npm run test

# Watch mode
npm run test:watch
```

## Building for Production

```bash
# Create production build
npm run build

# Preview the build
npm run preview
```

Build output will be in the `dist/` folder.

## License

MIT

## Author

Nikhil ([@Nikhil18207](https://github.com/Nikhil18207))
