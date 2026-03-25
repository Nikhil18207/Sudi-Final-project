import { Anchor, Settings, Wifi, WifiOff, AlertTriangle, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface HeaderProps {
  isConnected: boolean;
  totalBuoys: number;
  activeAlerts: number;
}

export const Header = ({ isConnected, totalBuoys, activeAlerts }: HeaderProps) => {
  return (
    <header className="h-16 border-b border-border bg-card/50 backdrop-blur-sm px-6 flex items-center justify-between">
      {/* Left - Title */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
          <Anchor className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-foreground">
            Smart Buoy Maritime Monitoring
          </h1>
          <p className="text-xs text-muted-foreground">ML-Powered Intrusion Detection</p>
        </div>
      </div>

      {/* Center - Stats */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary/50 border border-border">
          <Radio className="h-4 w-4 text-primary" />
          <span className="text-sm text-muted-foreground">Buoys:</span>
          <span className="text-sm font-semibold text-foreground">{totalBuoys}</span>
        </div>
        
        <div className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-lg border",
          activeAlerts > 0 
            ? "bg-status-violation/10 border-status-violation/30" 
            : "bg-secondary/50 border-border"
        )}>
          <AlertTriangle className={cn(
            "h-4 w-4",
            activeAlerts > 0 ? "text-status-violation" : "text-muted-foreground"
          )} />
          <span className="text-sm text-muted-foreground">Active Alerts:</span>
          <span className={cn(
            "text-sm font-semibold",
            activeAlerts > 0 ? "text-status-violation" : "text-foreground"
          )}>
            {activeAlerts}
          </span>
        </div>
      </div>

      {/* Right - Connection & Settings */}
      <div className="flex items-center gap-4">
        <div className={cn(
          "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium",
          isConnected 
            ? "bg-status-safe/10 text-status-safe border border-status-safe/30" 
            : "bg-status-violation/10 text-status-violation border border-status-violation/30"
        )}>
          {isConnected ? (
            <>
              <span className="connection-dot connected" />
              <Wifi className="h-4 w-4" />
              <span>Connected</span>
            </>
          ) : (
            <>
              <span className="connection-dot disconnected" />
              <WifiOff className="h-4 w-4" />
              <span>Disconnected</span>
            </>
          )}
        </div>
        
        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
          <Settings className="h-5 w-5" />
        </Button>
      </div>
    </header>
  );
};
