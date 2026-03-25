import { useState } from "react";
import { AlertData } from "@/types/buoy";
import { StatusBadge } from "./StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChevronDown, ChevronUp, MapPin, Clock, Check, Ship, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface AlertCardProps {
  alert: AlertData;
  onAcknowledge: (id: string) => void;
  onDispatch: (id: string) => void;
  onDismiss: (id: string) => void;
}

const stripeClass = {
  SAFE: "alert-stripe-safe",
  WARNING: "alert-stripe-warning",
  VIOLATION: "alert-stripe-violation",
};

export const AlertCard = ({ alert, onAcknowledge, onDispatch, onDismiss }: AlertCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <Card className={cn(
      "overflow-hidden transition-all duration-200",
      alert.acknowledged ? "opacity-60" : "card-glow"
    )}>
      <div className="flex">
        {/* Severity stripe */}
        <div className={cn("w-1.5 flex-shrink-0", stripeClass[alert.level])} />
        
        <div className="flex-1 p-4">
          {/* Header */}
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2">
              <StatusBadge level={alert.level} size="sm" pulse={!alert.acknowledged && alert.level === "VIOLATION"} />
              <span className="text-sm font-medium text-foreground">{alert.buoy_id}</span>
            </div>
            {alert.acknowledged && (
              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                Acknowledged
              </span>
            )}
          </div>

          {/* Location & Time */}
          <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
            <div className="flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              <span>{alert.coordinates.lat.toFixed(4)}°N, {alert.coordinates.lon.toFixed(4)}°E</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{formatDate(alert.timestamp)} {formatTime(alert.timestamp)}</span>
            </div>
          </div>

          {/* Confidence */}
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs text-muted-foreground">Confidence:</span>
            <div className="relative w-12 h-12">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  className="stroke-muted"
                  strokeWidth="3"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  className={cn(
                    "gauge-fill",
                    alert.level === "SAFE" && "stroke-status-safe",
                    alert.level === "WARNING" && "stroke-status-warning",
                    alert.level === "VIOLATION" && "stroke-status-violation"
                  )}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={`${alert.confidence * 88} 88`}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-semibold">
                {Math.round(alert.confidence * 100)}%
              </span>
            </div>
          </div>

          {/* Expandable section */}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors mb-2"
          >
            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            Why This Alert
          </button>

          {isExpanded && (
            <div className="space-y-3 pt-2 border-t border-border">
              {/* Explanation */}
              <p className="text-sm text-muted-foreground">{alert.explanation}</p>

              {/* Sensor contributions */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">Sensor Contributions:</p>
                
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-16">IMU</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-chart-1 sensor-bar rounded-full"
                        style={{ width: `${alert.sensor_contributions.imu * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium w-10 text-right">
                      {Math.round(alert.sensor_contributions.imu * 100)}%
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-16">Ultrasonic</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-chart-2 sensor-bar rounded-full"
                        style={{ width: `${alert.sensor_contributions.ultrasonic * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium w-10 text-right">
                      {Math.round(alert.sensor_contributions.ultrasonic * 100)}%
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-16">GPS</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-chart-3 sensor-bar rounded-full"
                        style={{ width: `${alert.sensor_contributions.gps * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium w-10 text-right">
                      {Math.round(alert.sensor_contributions.gps * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Actions */}
          {!alert.acknowledged && (
            <div className="flex gap-2 mt-3 pt-3 border-t border-border">
              <Button 
                size="sm" 
                variant="outline"
                className="flex-1 text-xs"
                onClick={() => onAcknowledge(alert.id)}
              >
                <Check className="h-3 w-3 mr-1" />
                Acknowledge
              </Button>
              <Button 
                size="sm" 
                className="flex-1 text-xs bg-primary hover:bg-primary/90"
                onClick={() => onDispatch(alert.id)}
              >
                <Ship className="h-3 w-3 mr-1" />
                Dispatch
              </Button>
              <Button 
                size="sm" 
                variant="ghost"
                className="text-xs text-muted-foreground"
                onClick={() => onDismiss(alert.id)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};
