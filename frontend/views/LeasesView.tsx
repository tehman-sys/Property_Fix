import { FileText } from "lucide-react";
import { Badge, EmptyState, Header, Table } from "../components/Parts";
import { btnDanger, btnGhost, btnPrimary, inputCls, money } from "../lib/ui";
import type { Lease } from "../lib/types";
import { useState } from "react";
import { SearchBar } from "../components/SearchBar";
import { matches } from "../lib/search";

type Props = {
  leases: Lease[];
  tenantName: (id: string) => string;
  unitLabel: (id: string) => string;
  onCreate: () => void;
  onSign: (leaseId: string) => void;
  onEdit: (l: Lease) => void;
  onDelete: (leaseId: string) => void;
};

export function LeasesView({ leases, tenantName, unitLabel, onCreate, onSign, onEdit, onDelete }: Props) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const shown = leases.filter(
    (l) =>
      (status === "All" || l.status === status) &&
      matches(q, tenantName(l.tenantId), unitLabel(l.unitId), l.status, l.start, l.end)
  );
  return (
    <>
      <Header
        title="Leases"
        subtitle="A lease links one tenant to one unit."
        action={<button className={btnPrimary} onClick={onCreate}>Create lease</button>}
      />
      {leases.length > 0 && (
        <SearchBar value={q} onChange={setQ} placeholder="Search by tenant, unit, status or date...">
          <select className={`${inputCls} w-auto`} value={status} onChange={(e) => setStatus(e.target.value)}>
            {["All", "Draft", "Active", "Expired"].map((s) => (
              <option key={s} value={s}>{s === "All" ? "All statuses" : s}</option>
            ))}
          </select>
        </SearchBar>
      )}
      {leases.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No leases yet"
          text="A lease connects a tenant to a unit and sets the monthly rent. You need at least one unit and one tenant first."
          action={<button className={btnPrimary} onClick={onCreate}>Create lease</button>}
        />
      ) : (
        <Table head={["Tenant", "Unit", "Rent / month", "Period", "Status", ""]}>
          {shown.map((l) => (
            <tr key={l.id}>
              <td className="px-4 py-3 font-medium">{tenantName(l.tenantId)}</td>
              <td className="px-4 py-3">{unitLabel(l.unitId)}</td>
              <td className="px-4 py-3">{money(l.rent)}</td>
              <td className="px-4 py-3 text-slate-500">{l.start} to {l.end}</td>
              <td className="px-4 py-3"><Badge text={l.status} /></td>
              <td className="px-4 py-3 text-right">
                <div className="flex justify-end gap-2">
                  {l.status === "Draft" && (
                    <button className={btnGhost} onClick={() => onSign(l.id)}>Mark signed</button>
                  )}
                  {l.status !== "Expired" && (
                    <button className={btnGhost} onClick={() => onEdit(l)}>Edit</button>
                  )}
                  <button className={btnDanger} onClick={() => onDelete(l.id)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      )}

      {leases.length > 0 && shown.length === 0 && (
        <p className="mt-4 text-sm text-slate-500">{`No leases match "${q}".`}</p>
      )}
    </>
  );
}