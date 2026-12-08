import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { exportCsv, type Report } from "@/lib/export";
import { fmtDate, ROLE_LABEL, useStore, type ActionType } from "@/lib/store";

export const Route = createFileRoute("/logs")({
  head: () => ({ meta: [{ title: "Activity Logs — JJAM Trading" }, { name: "description", content: "Review and export the system audit trail." }] }),
  component: ActivityLogs,
});

const ACTIONS: ActionType[] = ["Login", "Sale Recorded", "Stock-In", "Delivery Release", "Price Change", "Stock Adjustment", "Product Added"];

function ActivityLogs() {
  const logs = useStore((s) => s.logs);
  const [action, setAction] = useState("all");
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return logs.filter((entry) =>
      (action === "all" || entry.action === action) &&
      (!query || `${entry.user} ${entry.record} ${entry.note}`.toLocaleLowerCase().includes(query)),
    );
  }, [action, logs, search]);

  const exportTrail = () => {
    try {
      const report: Report = {
        title: "Activity Audit Trail",
        columns: ["Timestamp", "User", "Role", "Action Type", "Affected Item / Record", "Reason / Notes"],
        rows: filtered.map((entry) => [fmtDate(entry.date), entry.user, ROLE_LABEL[entry.role], entry.action, entry.record, entry.note]),
      };
      exportCsv(report);
      toast.success("Audit trail exported");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not export audit trail");
    }
  };

  return (
    <AppShell title="Activity Logs" subtitle={`${filtered.length} audit entr${filtered.length === 1 ? "y" : "ies"}`} allow={["owner", "audit"]}
      actions={<Button onClick={exportTrail}><FileDown className="h-4 w-4" /><span className="hidden sm:inline">Export Audit Trail (CSV)</span></Button>}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input aria-label="Search audit trail" placeholder="Search user, record, or notes" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select value={action} onValueChange={setAction}>
          <SelectTrigger aria-label="Filter by action" className="sm:w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All actions</SelectItem>
            {ACTIONS.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Timestamp</TableHead><TableHead>User</TableHead><TableHead>Action Type</TableHead><TableHead>Affected Item / Record</TableHead><TableHead>Reason / Notes</TableHead></TableRow></TableHeader>
          <TableBody>
            {filtered.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(entry.date)}</TableCell>
                <TableCell><div className="font-medium">{entry.user}</div><Badge variant="outline" className="mt-1">{ROLE_LABEL[entry.role]}</Badge></TableCell>
                <TableCell><Badge variant={entry.action === "Stock Adjustment" ? "warning" : "secondary"}>{entry.action}</Badge></TableCell>
                <TableCell className="font-medium">{entry.record}</TableCell>
                <TableCell className="text-muted-foreground">{entry.note || "—"}</TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && <TableRow><TableCell colSpan={5} className="py-10 text-center text-muted-foreground">No matching activity logs.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </AppShell>
  );
}
