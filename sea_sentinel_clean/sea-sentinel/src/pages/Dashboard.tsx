import { useState, useEffect, useCallback } from "react";
import { useWebSocket } from "@/hooks/useWebSocket";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Anchor, Settings, Wifi, WifiOff, AlertTriangle, Radio,
  Map, BarChart3, List, ChevronLeft, ChevronRight, Bell,
  Filter, MapPin, Clock, Check, Ship, X, ChevronDown, ChevronUp,
  Battery, Activity
} from "lucide-react";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, ResponsiveContainer } from "recharts";
import { MapContainer, TileLayer, Marker, Circle, Polyline, Popup } from "react-leaflet";
import { DivIcon, LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";

// Types
type AlertLevel = "SAFE" | "WARNING" | "VIOLATION";

interface BuoyData {
  buoy_id: string;
  timestamp: string;
  gps: { lat: number; lon: number; speed: number };
  battery: number;
  rssi: number;
  alert: {
    level: AlertLevel;
    confidence: number;
    sensor_contributions: { imu: number; ultrasonic: number; gps: number };
    explanation: string;
  };
}

interface AlertData {
  id: string;
  buoy_id: string;
  level: AlertLevel;
  confidence: number;
  sensor_contributions: { imu: number; ultrasonic: number; gps: number };
  explanation: string;
  timestamp: string;
  coordinates: { lat: number; lon: number };
  acknowledged: boolean;
}

// Mock data
const mockBuoys: BuoyData[] = [
  { buoy_id: "BUOY_001", timestamp: new Date().toISOString(), gps: { lat: 13.0827, lon: 80.2707, speed: 0.2 }, battery: 78, rssi: -65, alert: { level: "SAFE", confidence: 0.95, sensor_contributions: { imu: 0.12, ultrasonic: 0.15, gps: 0.08 }, explanation: "Normal wave patterns detected." } },
  { buoy_id: "BUOY_002", timestamp: new Date().toISOString(), gps: { lat: 13.0750, lon: 80.2850, speed: 0.1 }, battery: 92, rssi: -58, alert: { level: "WARNING", confidence: 0.87, sensor_contributions: { imu: 0.67, ultrasonic: 0.89, gps: 0.34 }, explanation: "Boat wake pattern detected." } },
];

const mockAlerts: AlertData[] = [
  { id: "ALT_002", buoy_id: "BUOY_002", level: "WARNING", confidence: 0.87, sensor_contributions: { imu: 0.67, ultrasonic: 0.89, gps: 0.34 }, explanation: "Boat wake pattern detected.", timestamp: new Date().toISOString(), coordinates: { lat: 13.0750, lon: 80.2850 }, acknowledged: false },
];

// Status Badge Component
const StatusBadge = ({ level, size = "md" }: { level: AlertLevel; size?: "sm" | "md" }) => {
  const config = {
    SAFE: { bg: "bg-status-safe/20", text: "text-status-safe", dot: "bg-status-safe" },
    WARNING: { bg: "bg-status-warning/20", text: "text-status-warning", dot: "bg-status-warning" },
    VIOLATION: { bg: "bg-status-violation/20", text: "text-status-violation", dot: "bg-status-violation" },
  };
  const sizeClass = size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm";

  return (
    <span className={cn("inline-flex items-center font-semibold rounded-full border border-current/30", config[level].bg, config[level].text, sizeClass)}>
      <span className={cn("w-1.5 h-1.5 rounded-full mr-1.5", config[level].dot)} />
      {level}
    </span>
  );
};

// Alert Card Component
const AlertCard = ({ alert, onAcknowledge }: { alert: AlertData; onAcknowledge: (id: string) => void }) => {
  const [expanded, setExpanded] = useState(false);
  const stripeClass = { SAFE: "bg-status-safe", WARNING: "bg-status-warning", VIOLATION: "bg-status-violation" };

  return (
    <Card className={cn("overflow-hidden", alert.acknowledged && "opacity-60")}>
      <div className="flex">
        <div className={cn("w-1.5 flex-shrink-0", stripeClass[alert.level])} />
        <div className="flex-1 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <StatusBadge level={alert.level} size="sm" />
              <span className="text-sm font-medium">{alert.buoy_id}</span>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
            <div className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              <span>{alert.coordinates.lat.toFixed(4)}°N</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{new Date(alert.timestamp).toLocaleTimeString()}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-muted-foreground">Confidence:</span>
            <span className="text-sm font-bold">{Math.round(alert.confidence * 100)}%</span>
          </div>
          <button onClick={() => setExpanded(!expanded)} className="flex items-center gap-1 text-xs text-primary mb-2">
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            Why This Alert
          </button>
          {expanded && (
            <div className="pt-2 border-t border-border space-y-2">
              <p className="text-sm text-muted-foreground">{alert.explanation}</p>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs w-16">IMU</span>
                  <div className="flex-1 h-2 bg-muted rounded-full"><div className="h-full bg-chart-1 rounded-full" style={{ width: `${alert.sensor_contributions.imu * 100}%` }} /></div>
                  <span className="text-xs w-8">{Math.round(alert.sensor_contributions.imu * 100)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs w-16">Ultrasonic</span>
                  <div className="flex-1 h-2 bg-muted rounded-full"><div className="h-full bg-chart-2 rounded-full" style={{ width: `${alert.sensor_contributions.ultrasonic * 100}%` }} /></div>
                  <span className="text-xs w-8">{Math.round(alert.sensor_contributions.ultrasonic * 100)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs w-16">GPS</span>
                  <div className="flex-1 h-2 bg-muted rounded-full"><div className="h-full bg-chart-3 rounded-full" style={{ width: `${alert.sensor_contributions.gps * 100}%` }} /></div>
                  <span className="text-xs w-8">{Math.round(alert.sensor_contributions.gps * 100)}%</span>
                </div>
              </div>
            </div>
          )}
          {!alert.acknowledged && (
            <div className="flex gap-2 mt-3 pt-3 border-t border-border">
              <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => onAcknowledge(alert.id)}>
                <Check className="h-3 w-3 mr-1" /> Acknowledge
              </Button>
              <Button size="sm" className="flex-1 text-xs">
                <Ship className="h-3 w-3 mr-1" /> Dispatch
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

// Main Dashboard
const Dashboard = () => {
  const [buoys, setBuoys] = useState<BuoyData[]>(mockBuoys);
  const [alerts, setAlerts] = useState<AlertData[]>(mockAlerts);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [chartData, setChartData] = useState<any[]>([]);

  const handleMessage = useCallback((msg: any) => {
    if (msg.type !== "sensor_update") return;

    // Update matching buoy with live data
    setBuoys(prev => prev.map(b =>
      b.buoy_id === msg.buoy_id
        ? {
          ...b,
          timestamp: msg.timestamp,
          gps: msg.gps ?? b.gps,
          battery: msg.battery ?? b.battery,
          rssi: msg.rssi ?? b.rssi,
          alert: {
            level: msg.level ?? b.alert.level,
            confidence: msg.confidence ?? b.alert.confidence,
            sensor_contributions: msg.sensor_contributions ?? b.alert.sensor_contributions,
            explanation: msg.explanation ?? b.alert.explanation,
          },
        }
        : b
    ));

    // Rolling 30-point chart window
    setChartData(prev => {
      const point = {
        time: new Date(msg.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        acc_x: Number(msg.imu?.acc_x ?? 0).toFixed(3),
        acc_y: Number(msg.imu?.acc_y ?? 0).toFixed(3),
        distance: Number(msg.ultrasonic?.distance ?? 0).toFixed(2),
      };
      return [...prev.slice(-29), point];
    });

    // Add alert for WARNING / VIOLATION (deduplicate within 60 s)
    if (msg.level && msg.level !== "SAFE") {
      setAlerts(prev => {
        const recent = prev.find(
          a => a.buoy_id === msg.buoy_id && !a.acknowledged && a.level === msg.level
        );
        if (recent && Date.now() - new Date(recent.timestamp).getTime() < 60_000) return prev;

        const newAlert: AlertData = {
          id: `ALT_${Date.now()}`,
          buoy_id: msg.buoy_id,
          level: msg.level,
          confidence: msg.confidence ?? 0,
          sensor_contributions: msg.sensor_contributions ?? { imu: 0, ultrasonic: 0, gps: 0 },
          explanation: msg.explanation ?? "",
          timestamp: msg.timestamp,
          coordinates: { lat: msg.gps?.lat ?? 0, lon: msg.gps?.lon ?? 0 },
          acknowledged: false,
        };
        return [newAlert, ...prev].slice(0, 20);
      });
    }
  }, []);

  const { isConnected } = useWebSocket({
    url: "ws://localhost:8080/ws",
    onMessage: handleMessage,
  });

  const handleAcknowledge = (id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
  };

  const activeAlerts = alerts.filter(a => !a.acknowledged && a.level !== "SAFE").length;

  return (
    <div className="h-screen w-full flex flex-col bg-background">
      {/* Header */}
      <header className="h-16 border-b border-border bg-card/50 px-6 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
            <Anchor className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Smart Buoy Maritime Monitoring</h1>
            <p className="text-xs text-muted-foreground">ML-Powered Intrusion Detection</p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary/50 border border-border">
            <Radio className="h-4 w-4 text-primary" />
            <span className="text-sm">Buoys: <strong>{buoys.length}</strong></span>
          </div>
          <div className={cn("flex items-center gap-2 px-4 py-2 rounded-lg border", activeAlerts > 0 ? "bg-status-violation/10 border-status-violation/30" : "bg-secondary/50 border-border")}>
            <AlertTriangle className={cn("h-4 w-4", activeAlerts > 0 ? "text-status-violation" : "text-muted-foreground")} />
            <span className="text-sm">Alerts: <strong className={activeAlerts > 0 ? "text-status-violation" : ""}>{activeAlerts}</strong></span>
          </div>
          <div className={cn("flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium border", isConnected ? "bg-status-safe/10 text-status-safe border-status-safe/30" : "bg-status-violation/10 text-status-violation border-status-violation/30")}>
            <span className={cn("w-2 h-2 rounded-full", isConnected ? "bg-status-safe" : "bg-status-violation")} />
            {isConnected ? <Wifi className="h-4 w-4" /> : <WifiOff className="h-4 w-4" />}
            <span>{isConnected ? "Connected" : "Disconnected"}</span>
          </div>
          <Button variant="ghost" size="icon"><Settings className="h-5 w-5" /></Button>
        </div>
      </header>

      {/* Main */}
      <div className="flex-1 flex min-h-0">
        {/* Sidebar */}
        <aside className={cn("h-full bg-sidebar border-r border-sidebar-border flex flex-col transition-all", sidebarCollapsed ? "w-16" : "w-56")}>
          <div className="h-16 flex items-center justify-center border-b border-sidebar-border">
            <Anchor className="h-5 w-5 text-sidebar-primary" />
            {!sidebarCollapsed && <span className="ml-2 font-bold">SmartBuoy</span>}
          </div>
          <nav className="flex-1 p-3 space-y-1">
            {[{ icon: Map, label: "Map View" }, { icon: AlertTriangle, label: "Alerts" }, { icon: BarChart3, label: "Sensors" }, { icon: List, label: "Fleet" }].map((item, i) => (
              <Button key={i} variant="ghost" className={cn("w-full justify-start gap-3", sidebarCollapsed && "justify-center px-2", i === 0 && "bg-sidebar-accent")}>
                <item.icon className="h-4 w-4" />
                {!sidebarCollapsed && <span className="text-sm">{item.label}</span>}
              </Button>
            ))}
          </nav>
          <div className="p-3 border-t border-sidebar-border">
            <Button variant="ghost" className={cn("w-full justify-start gap-3 text-muted-foreground", sidebarCollapsed && "justify-center px-2")} onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>
              {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <><ChevronLeft className="h-4 w-4" /><span className="text-sm">Collapse</span></>}
            </Button>
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1 flex flex-col min-h-0 overflow-auto">
          {/* Map placeholder + Alerts */}
          <div className="flex min-h-[350px] flex-shrink-0">
            <div className="flex-[3] min-w-0 bg-card/50 border-r border-border p-4 relative">
              <div className="h-full rounded-lg bg-secondary/30 border border-border flex items-center justify-center">
                <div className="text-center">
                  <Map className="h-16 w-16 text-primary/50 mx-auto mb-4" />
                  <p className="text-lg font-medium text-foreground">Interactive Map Panel</p>
                  <p className="text-sm text-muted-foreground">Chennai Coast Region • {buoys.length} Buoys Active</p>
                  <div className="flex justify-center gap-4 mt-4">
                    {buoys.map(b => (
                      <div key={b.buoy_id} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border">
                        <div className={cn("w-3 h-3 rounded-full", b.alert.level === "SAFE" ? "bg-status-safe" : b.alert.level === "WARNING" ? "bg-status-warning" : "bg-status-violation")} />
                        <span className="text-xs">{b.buoy_id}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="absolute bottom-8 left-8 bg-card/90 rounded-lg p-3 border border-border">
                <p className="text-xs font-medium mb-2">Legend</p>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-status-safe" /><span className="text-xs text-muted-foreground">Safe</span></div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-status-warning" /><span className="text-xs text-muted-foreground">Warning</span></div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-status-violation" /><span className="text-xs text-muted-foreground">Violation</span></div>
                </div>
              </div>
            </div>
            <div className="flex-[2] min-w-0 max-w-md h-full bg-card/30 border-l border-border">
              <div className="p-4 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-primary" />
                  <h2 className="font-semibold">Alerts</h2>
                  {activeAlerts > 0 && <span className="px-2 py-0.5 text-xs font-medium bg-status-violation/20 text-status-violation rounded-full">{activeAlerts} new</span>}
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8"><Filter className="h-4 w-4" /></Button>
              </div>
              <ScrollArea className="h-[280px] p-4">
                <div className="space-y-3">
                  {alerts.map(alert => <AlertCard key={alert.id} alert={alert} onAcknowledge={handleAcknowledge} />)}
                </div>
              </ScrollArea>
            </div>
          </div>

          {/* Sensor Charts */}
          <div className="grid grid-cols-3 gap-4 p-4 border-t border-border bg-card/30 flex-shrink-0">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-sm">IMU Waveform</h3>
              </div>
              <ResponsiveContainer width="100%" height={120}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Line type="monotone" dataKey="acc_x" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="acc_y" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <Radio className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-sm">Ultrasonic Distance</h3>
              </div>
              <ResponsiveContainer width="100%" height={120}>
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Area type="monotone" dataKey="distance" stroke="hsl(var(--chart-2))" fill="hsl(var(--chart-2) / 0.2)" />
                </AreaChart>
              </ResponsiveContainer>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <Battery className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-sm">System Health</h3>
              </div>
              <div className="flex justify-around items-center h-[120px]">
                <div className="text-center">
                  <div className="relative w-16 h-16">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="none" className="stroke-muted" strokeWidth="3" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="hsl(var(--status-safe))" strokeWidth="3" strokeDasharray="70 88" />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">78%</span>
                  </div>
                  <span className="text-xs text-muted-foreground">Battery</span>
                </div>
                <div className="text-center">
                  <div className="relative w-16 h-16">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="none" className="stroke-muted" strokeWidth="3" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="hsl(var(--status-warning))" strokeWidth="3" strokeDasharray="40 88" />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">45W</span>
                  </div>
                  <span className="text-xs text-muted-foreground">Solar</span>
                </div>
                <div className="text-center">
                  <div className="relative w-16 h-16">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="14" fill="none" className="stroke-muted" strokeWidth="3" />
                      <circle cx="18" cy="18" r="14" fill="none" stroke="hsl(var(--primary))" strokeWidth="3" strokeDasharray="57 88" />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">-65</span>
                  </div>
                  <span className="text-xs text-muted-foreground">RSSI</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Buoy Table */}
          <Card className="m-4 flex-shrink-0">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold">Buoy Fleet Status</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="p-3 text-xs font-medium text-muted-foreground">Buoy ID</th>
                    <th className="p-3 text-xs font-medium text-muted-foreground">Status</th>
                    <th className="p-3 text-xs font-medium text-muted-foreground">Battery</th>
                    <th className="p-3 text-xs font-medium text-muted-foreground">Coordinates</th>
                    <th className="p-3 text-xs font-medium text-muted-foreground">Signal</th>
                  </tr>
                </thead>
                <tbody>
                  {buoys.map(buoy => (
                    <tr key={buoy.buoy_id} className="border-b border-border hover:bg-secondary/30">
                      <td className="p-3 font-medium">{buoy.buoy_id}</td>
                      <td className="p-3"><StatusBadge level={buoy.alert.level} size="sm" /></td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full">
                            <div className={cn("h-full rounded-full", buoy.battery > 50 ? "bg-status-safe" : buoy.battery > 20 ? "bg-status-warning" : "bg-status-violation")} style={{ width: `${buoy.battery}%` }} />
                          </div>
                          <span className="text-xs">{buoy.battery}%</span>
                        </div>
                      </td>
                      <td className="p-3 text-sm text-muted-foreground font-mono">{buoy.gps.lat.toFixed(4)}°N, {buoy.gps.lon.toFixed(4)}°E</td>
                      <td className="p-3 text-sm text-muted-foreground">{buoy.rssi} dBm</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
