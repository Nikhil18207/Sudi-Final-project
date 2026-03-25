import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from "react-leaflet";
import { Icon, DivIcon, LatLngExpression } from "leaflet";
import { BuoyData } from "@/types/buoy";
import { maritimeBoundary } from "@/lib/mockData";
import { StatusBadge } from "./StatusBadge";
import { Battery, Signal, Navigation, Waves } from "lucide-react";
import "leaflet/dist/leaflet.css";

interface MapPanelProps {
  buoys: BuoyData[];
  onBuoySelect: (buoyId: string) => void;
}

// Custom buoy marker icons
const createBuoyIcon = (level: "SAFE" | "WARNING" | "VIOLATION") => {
  const colors = {
    SAFE: "#22c55e",
    WARNING: "#f59e0b",
    VIOLATION: "#ef4444",
  };

  return new DivIcon({
    className: "custom-buoy-marker",
    html: `
      <div style="
        width: 32px;
        height: 32px;
        background: ${colors[level]};
        border-radius: 50%;
        border: 3px solid rgba(255,255,255,0.9);
        box-shadow: 0 0 15px ${colors[level]}80, 0 2px 8px rgba(0,0,0,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        animation: ${level === 'VIOLATION' ? 'pulse 1.5s infinite' : 'none'};
      ">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
          <circle cx="12" cy="5" r="3"/>
          <path d="M12 8v13"/>
          <path d="M5 21l7-3 7 3"/>
        </svg>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
};

// Map recenter component
const MapController = ({ center }: { center: LatLngExpression }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
};

export const MapPanel = ({ buoys, onBuoySelect }: MapPanelProps) => {
  // Calculate map center from buoys
  const center: LatLngExpression = buoys.length > 0
    ? [
        buoys.reduce((sum, b) => sum + b.gps.lat, 0) / buoys.length,
        buoys.reduce((sum, b) => sum + b.gps.lon, 0) / buoys.length,
      ]
    : [13.0827, 80.2707]; // Default to Chennai coast

  // Maritime boundary as polyline coordinates
  const boundaryCoords: LatLngExpression[] = maritimeBoundary.map(p => [p.lat, p.lon]);

  return (
    <div className="h-full w-full map-container relative">
      <MapContainer
        center={center}
        zoom={12}
        className="h-full w-full"
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Maritime boundary line */}
        <Polyline
          positions={boundaryCoords}
          pathOptions={{
            color: "#16a085",
            weight: 3,
            dashArray: "10, 10",
            opacity: 0.8,
          }}
        />

        {/* Buoy markers with detection zones */}
        {buoys.map((buoy) => (
          <Circle
            key={`zone-${buoy.buoy_id}`}
            center={[buoy.gps.lat, buoy.gps.lon]}
            radius={500}
            pathOptions={{
              color: buoy.alert.level === "VIOLATION" 
                ? "#ef4444" 
                : buoy.alert.level === "WARNING" 
                  ? "#f59e0b" 
                  : "#16a085",
              fillColor: buoy.alert.level === "VIOLATION" 
                ? "#ef4444" 
                : buoy.alert.level === "WARNING" 
                  ? "#f59e0b" 
                  : "#16a085",
              fillOpacity: 0.1,
              weight: 1,
              dashArray: "5, 5",
            }}
          />
        ))}

        {buoys.map((buoy) => (
          <Marker
            key={`marker-${buoy.buoy_id}`}
            position={[buoy.gps.lat, buoy.gps.lon]}
            icon={createBuoyIcon(buoy.alert.level)}
            eventHandlers={{
              click: () => onBuoySelect(buoy.buoy_id),
            }}
          >
            <Popup className="buoy-popup">
              <div className="min-w-[200px] p-1">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-foreground">{buoy.buoy_id}</span>
                  <StatusBadge level={buoy.alert.level} size="sm" />
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Navigation className="h-3 w-3" />
                    <span>{buoy.gps.lat.toFixed(4)}°N, {buoy.gps.lon.toFixed(4)}°E</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Waves className="h-3 w-3" />
                    <span>Speed: {buoy.gps.speed.toFixed(1)} m/s</span>
                  </div>
                  
                  <div className="flex items-center justify-between pt-2 border-t border-border">
                    <div className="flex items-center gap-1">
                      <Battery className="h-3 w-3 text-primary" />
                      <span className="text-xs">{buoy.battery}%</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Signal className="h-3 w-3 text-primary" />
                      <span className="text-xs">{buoy.rssi} dBm</span>
                    </div>
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Map legend */}
      <div className="absolute bottom-4 left-4 bg-card/90 backdrop-blur-sm rounded-lg p-3 border border-border z-[1000]">
        <p className="text-xs font-medium text-foreground mb-2">Legend</p>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-status-safe" />
            <span className="text-xs text-muted-foreground">Safe</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-status-warning" />
            <span className="text-xs text-muted-foreground">Warning</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-status-violation" />
            <span className="text-xs text-muted-foreground">Violation</span>
          </div>
          <div className="flex items-center gap-2 pt-1 border-t border-border">
            <div className="w-4 h-0.5 border-t-2 border-dashed border-primary" />
            <span className="text-xs text-muted-foreground">Boundary</span>
          </div>
        </div>
      </div>
    </div>
  );
};
