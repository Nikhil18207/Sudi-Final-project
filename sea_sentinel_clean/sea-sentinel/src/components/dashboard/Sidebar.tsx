import { useState } from "react";
import { 
  Map, 
  AlertTriangle, 
  BarChart3, 
  List, 
  Settings, 
  Radio,
  ChevronLeft,
  ChevronRight,
  Anchor
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SidebarProps {
  activeView: string;
  onViewChange: (view: string) => void;
}

const navItems = [
  { id: "map", label: "Map View", icon: Map },
  { id: "alerts", label: "Alerts", icon: AlertTriangle },
  { id: "sensors", label: "Sensors", icon: BarChart3 },
  { id: "fleet", label: "Fleet Status", icon: List },
];

const bottomItems = [
  { id: "settings", label: "Settings", icon: Settings },
];

export const Sidebar = ({ activeView, onViewChange }: SidebarProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <aside className={cn(
      "h-full bg-sidebar border-r border-sidebar-border flex flex-col transition-all duration-300",
      isCollapsed ? "w-16" : "w-56"
    )}>
      {/* Logo */}
      <div className="h-16 flex items-center justify-center border-b border-sidebar-border">
        <div className={cn(
          "flex items-center gap-2",
          isCollapsed && "justify-center"
        )}>
          <div className="p-2 rounded-lg bg-sidebar-primary/10">
            <Anchor className="h-5 w-5 text-sidebar-primary" />
          </div>
          {!isCollapsed && (
            <span className="font-bold text-sidebar-foreground">SmartBuoy</span>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => (
          <Button
            key={item.id}
            variant="ghost"
            className={cn(
              "w-full justify-start gap-3 h-10",
              isCollapsed && "justify-center px-2",
              activeView === item.id 
                ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                : "text-sidebar-foreground hover:bg-sidebar-accent/50"
            )}
            onClick={() => onViewChange(item.id)}
          >
            <item.icon className="h-4 w-4 flex-shrink-0" />
            {!isCollapsed && <span className="text-sm">{item.label}</span>}
          </Button>
        ))}
      </nav>

      {/* Bottom items */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        {bottomItems.map((item) => (
          <Button
            key={item.id}
            variant="ghost"
            className={cn(
              "w-full justify-start gap-3 h-10 text-sidebar-foreground hover:bg-sidebar-accent/50",
              isCollapsed && "justify-center px-2"
            )}
            onClick={() => onViewChange(item.id)}
          >
            <item.icon className="h-4 w-4 flex-shrink-0" />
            {!isCollapsed && <span className="text-sm">{item.label}</span>}
          </Button>
        ))}

        {/* Collapse toggle */}
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-start gap-3 h-10 text-muted-foreground hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
            isCollapsed && "justify-center px-2"
          )}
          onClick={() => setIsCollapsed(!isCollapsed)}
        >
          {isCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronLeft className="h-4 w-4" />
              <span className="text-sm">Collapse</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  );
};
