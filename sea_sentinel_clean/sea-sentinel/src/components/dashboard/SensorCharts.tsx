import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Activity, Radio, Battery, Sun, Wifi } from "lucide-react";
import { generateIMUData, generateUltrasonicData } from "@/lib/mockData";

interface GaugeProps {
  value: number;
  max: number;
  label: string;
  icon: React.ReactNode;
  color: string;
  unit?: string;
}

const Gauge = ({ value, max, label, icon, color, unit = "%" }: GaugeProps) => {
  const percentage = (value / max) * 100;
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-24">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            className="stroke-muted"
            strokeWidth="8"
          />
          <circle
            cx="50"
            cy="50"
            r="40"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          {icon}
          <span className="text-lg font-bold mt-1">{value}{unit}</span>
        </div>
      </div>
      <span className="text-xs text-muted-foreground mt-2">{label}</span>
    </div>
  );
};

export const SensorCharts = () => {
  const [imuData, setImuData] = useState(generateIMUData());
  const [ultrasonicData, setUltrasonicData] = useState(generateUltrasonicData());
  const [systemHealth, setSystemHealth] = useState({
    battery: 78,
    solar: 45,
    rssi: -65,
  });

  // Auto-update data every 500ms
  useEffect(() => {
    const interval = setInterval(() => {
      setImuData(generateIMUData());
      setUltrasonicData(generateUltrasonicData());
      setSystemHealth({
        battery: Math.max(20, Math.min(100, systemHealth.battery + (Math.random() - 0.5) * 2)),
        solar: Math.max(0, Math.min(100, 40 + Math.random() * 30)),
        rssi: Math.max(-90, Math.min(-40, systemHealth.rssi + (Math.random() - 0.5) * 5)),
      });
    }, 500);

    return () => clearInterval(interval);
  }, [systemHealth]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4">
      {/* IMU Waveform */}
      <Card className="p-4 card-glow">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">IMU Waveform</h3>
          <span className="text-xs text-muted-foreground ml-auto">Real-time</span>
        </div>
        <ResponsiveContainer width="100%" height={150}>
          <LineChart data={imuData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="time" 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              tickLine={false}
            />
            <YAxis 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              tickLine={false}
              domain={[-1, 11]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                fontSize: '12px',
              }}
            />
            <Line 
              type="monotone" 
              dataKey="acc_x" 
              stroke="hsl(var(--chart-1))" 
              strokeWidth={2}
              dot={false}
              name="X-Axis"
            />
            <Line 
              type="monotone" 
              dataKey="acc_y" 
              stroke="hsl(var(--chart-2))" 
              strokeWidth={2}
              dot={false}
              name="Y-Axis"
            />
            <Line 
              type="monotone" 
              dataKey="acc_z" 
              stroke="hsl(var(--chart-3))" 
              strokeWidth={2}
              dot={false}
              name="Z-Axis"
            />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex justify-center gap-4 mt-2">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-chart-1" />
            <span className="text-xs text-muted-foreground">X</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-chart-2" />
            <span className="text-xs text-muted-foreground">Y</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-chart-3" />
            <span className="text-xs text-muted-foreground">Z</span>
          </div>
        </div>
      </Card>

      {/* Ultrasonic Distance */}
      <Card className="p-4 card-glow">
        <div className="flex items-center gap-2 mb-4">
          <Radio className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">Ultrasonic Distance</h3>
          <span className="text-xs text-muted-foreground ml-auto">Real-time</span>
        </div>
        <ResponsiveContainer width="100%" height={150}>
          <AreaChart data={ultrasonicData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis 
              dataKey="time" 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              tickLine={false}
            />
            <YAxis 
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
              axisLine={{ stroke: 'hsl(var(--border))' }}
              tickLine={false}
              domain={[0, 100]}
              unit="m"
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                fontSize: '12px',
              }}
              formatter={(value: number) => [`${value}m`, 'Distance']}
            />
            <defs>
              <linearGradient id="distanceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.4}/>
                <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <Area 
              type="monotone" 
              dataKey="distance" 
              stroke="hsl(var(--chart-2))" 
              strokeWidth={2}
              fill="url(#distanceGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
        <div className="text-center mt-2">
          <span className="text-2xl font-bold text-foreground">
            {ultrasonicData[ultrasonicData.length - 1]?.distance}
          </span>
          <span className="text-sm text-muted-foreground ml-1">meters</span>
        </div>
      </Card>

      {/* System Health */}
      <Card className="p-4 card-glow">
        <div className="flex items-center gap-2 mb-4">
          <Battery className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">System Health</h3>
          <span className="text-xs text-muted-foreground ml-auto">BUOY_001</span>
        </div>
        <div className="flex justify-around items-center h-[150px]">
          <Gauge
            value={Math.round(systemHealth.battery)}
            max={100}
            label="Battery"
            icon={<Battery className="h-4 w-4 text-status-safe" />}
            color="hsl(var(--status-safe))"
          />
          <Gauge
            value={Math.round(systemHealth.solar)}
            max={100}
            label="Solar Input"
            icon={<Sun className="h-4 w-4 text-status-warning" />}
            color="hsl(var(--status-warning))"
            unit="W"
          />
          <Gauge
            value={Math.abs(Math.round(systemHealth.rssi))}
            max={100}
            label="LoRa RSSI"
            icon={<Wifi className="h-4 w-4 text-primary" />}
            color="hsl(var(--primary))"
            unit="dBm"
          />
        </div>
      </Card>
    </div>
  );
};
