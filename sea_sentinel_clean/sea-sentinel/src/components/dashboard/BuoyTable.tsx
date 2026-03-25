import { useState } from "react";
import { BuoyData } from "@/types/buoy";
import { StatusBadge } from "./StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowUpDown, Eye, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface BuoyTableProps {
  buoys: BuoyData[];
  onViewDetails: (buoyId: string) => void;
}

type SortField = "buoy_id" | "level" | "battery" | "timestamp";
type SortDirection = "asc" | "desc";

export const BuoyTable = ({ buoys, onViewDetails }: BuoyTableProps) => {
  const [sortField, setSortField] = useState<SortField>("timestamp");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortedBuoys = [...buoys].sort((a, b) => {
    let comparison = 0;
    switch (sortField) {
      case "buoy_id":
        comparison = a.buoy_id.localeCompare(b.buoy_id);
        break;
      case "level":
        const levelOrder = { VIOLATION: 0, WARNING: 1, SAFE: 2 };
        comparison = levelOrder[a.alert.level] - levelOrder[b.alert.level];
        break;
      case "battery":
        comparison = a.battery - b.battery;
        break;
      case "timestamp":
        comparison = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
        break;
    }
    return sortDirection === "asc" ? comparison : -comparison;
  });

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  };

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
      onClick={() => handleSort(field)}
    >
      {children}
      <ArrowUpDown className={cn(
        "ml-1 h-3 w-3",
        sortField === field && "text-primary"
      )} />
    </Button>
  );

  return (
    <Card className="m-4 card-glow overflow-hidden">
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold text-foreground">Buoy Fleet Status</h3>
        <p className="text-xs text-muted-foreground mt-1">
          {buoys.length} buoys deployed • {buoys.filter(b => b.alert.level === "VIOLATION").length} violations
        </p>
      </div>
      
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-border">
              <TableHead className="w-[120px]">
                <SortButton field="buoy_id">Buoy ID</SortButton>
              </TableHead>
              <TableHead className="w-[120px]">
                <SortButton field="level">Status</SortButton>
              </TableHead>
              <TableHead className="w-[150px]">
                <SortButton field="battery">Battery</SortButton>
              </TableHead>
              <TableHead className="w-[120px]">
                <SortButton field="timestamp">Last Update</SortButton>
              </TableHead>
              <TableHead>Coordinates</TableHead>
              <TableHead className="w-[80px] text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedBuoys.map((buoy) => (
              <TableRow 
                key={buoy.buoy_id}
                className="table-row-maritime border-border"
              >
                <TableCell className="font-medium">{buoy.buoy_id}</TableCell>
                <TableCell>
                  <StatusBadge level={buoy.alert.level} size="sm" />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          buoy.battery > 50 ? "bg-status-safe" :
                          buoy.battery > 20 ? "bg-status-warning" : "bg-status-violation"
                        )}
                        style={{ width: `${buoy.battery}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground w-10">
                      {buoy.battery}%
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatTime(buoy.timestamp)}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground font-mono">
                  {buoy.gps.lat.toFixed(4)}°N, {buoy.gps.lon.toFixed(4)}°E
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onViewDetails(buoy.buoy_id)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};
