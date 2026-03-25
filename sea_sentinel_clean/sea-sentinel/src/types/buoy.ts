export type AlertLevel = "SAFE" | "WARNING" | "VIOLATION";

export interface GPS {
  lat: number;
  lon: number;
  speed: number;
}

export interface IMU {
  acc_x: number;
  acc_y: number;
  acc_z: number;
  gyr_x: number;
  gyr_y: number;
  gyr_z: number;
}

export interface Ultrasonic {
  distance: number;
}

export interface SensorContributions {
  imu: number;
  ultrasonic: number;
  gps: number;
}

export interface Alert {
  level: AlertLevel;
  confidence: number;
  sensor_contributions: SensorContributions;
  explanation: string;
}

export interface BuoyData {
  buoy_id: string;
  timestamp: string;
  gps: GPS;
  imu: IMU;
  ultrasonic: Ultrasonic;
  battery: number;
  rssi: number;
  alert: Alert;
}

export interface AlertData extends Alert {
  id: string;
  buoy_id: string;
  timestamp: string;
  coordinates: { lat: number; lon: number };
  acknowledged: boolean;
}

export interface WebSocketMessage {
  type: "sensor_update" | "alert";
  buoy_id: string;
  timestamp: string;
  gps?: GPS;
  imu?: IMU;
  ultrasonic?: Ultrasonic;
  battery?: number;
  rssi?: number;
  level?: AlertLevel;
  confidence?: number;
  sensor_contributions?: SensorContributions;
  explanation?: string;
}
