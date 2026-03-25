import { AlertData } from "@/types/buoy";
import { AlertCard } from "./AlertCard";
import { Bell, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AlertPanelProps {
  alerts: AlertData[];
  onAcknowledge: (id: string) => void;
  onDispatch: (id: string) => void;
  onDismiss: (id: string) => void;
}

export const AlertPanel = ({ alerts, onAcknowledge, onDispatch, onDismiss }: AlertPanelProps) => {
  const unacknowledgedCount = alerts.filter(a => !a.acknowledged).length;

  return (
    <div className="h-full flex flex-col bg-card/30 border-l border-border">
      {/* Header */}
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          <h2 className="font-semibold text-foreground">Alerts</h2>
          {unacknowledgedCount > 0 && (
            <span className="px-2 py-0.5 text-xs font-medium bg-status-violation/20 text-status-violation rounded-full">
              {unacknowledgedCount} new
            </span>
          )}
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
          <Filter className="h-4 w-4" />
        </Button>
      </div>

      {/* Alert List */}
      <ScrollArea className="flex-1 custom-scrollbar">
        <div className="p-4 space-y-3">
          {alerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p className="text-sm">No alerts at this time</p>
            </div>
          ) : (
            alerts.map((alert) => (
              <AlertCard
                key={alert.id}
                alert={alert}
                onAcknowledge={onAcknowledge}
                onDispatch={onDispatch}
                onDismiss={onDismiss}
              />
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
};
