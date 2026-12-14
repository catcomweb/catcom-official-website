import React, { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getExpandedRowModel,
  flexRender,
} from "@tanstack/react-table";
import toast from "react-hot-toast";
import styles from "./SccAttendanceOverview.module.css";
import {
  fetchSccOverview,
  fetchSccGroupMembers,
  fetchSccMembersForPrint,
  fetchGroupAttendanceByDateAdmin,
  fetchGroupMeetingAdmin,
  fetchGroupVisitorsAdmin,
  fetchAttendanceGroups,
} from "@/api/attendance.api";
import { exportSingleCSV, exportSinglePDF } from "@/pages/AttendanceAdmin/widgets/AttendanceTable/utils/attendanceExport";

const isActiveMember = (m) =>
  m.in_session !== false && Number(m.present_60d || 0) >= 2;

const openPrintWindow = (html) => {
  const win = window.open("", "_blank", "width=1000,height=700");
  if (!win) {
    alert("Please allow popups for this site and try again.");
    return;
  }
  win.document.write(html);
  win.document.close();
  win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 300);
  setTimeout(() => { if (win && !win.closed) { win.focus(); win.print(); } }, 700);
};

const exportAllSccMembersPDF = (members, mode) => {
  const filtered = mode === "active" ? members.filter(isActiveMember) : members;
  const rows = filtered.map((m, i) => `
    <tr style="background:${i % 2 === 0 ? "#fff" : "#f9fafb"}">
      <td>${i + 1}</td>
      <td><strong>${m.name}</strong></td>
      <td>${m.phone || "—"}</td>
      <td>${m.role || "—"}</td>
      <td>${m.group_name || "—"}</td>
      <td>${m.family_name || "—"}</td>
      <td>${m.in_session === false ? "On Break" : "In Session"}</td>
      <td style="text-align:center">${m.present_60d ?? 0}</td>
    </tr>`).join("");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
  <title>SCC Members — ${mode === "active" ? "Active" : "All"}</title>
  <style>
    @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}
    body{font-family:'Segoe UI',sans-serif;padding:32px;color:#1c3a3a;margin:0;}
    h1{font-size:20px;font-weight:800;margin:0 0 4px;}
    p{font-size:13px;color:#6b7280;margin:0 0 18px;}
    table{width:100%;border-collapse:collapse;font-size:12px;}
    th{background:#1c3a3a;color:#fff;padding:9px 10px;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.06em;}
    td{padding:8px 10px;border-bottom:1px solid #f3f4f6;vertical-align:middle;}
    .footer{margin-top:24px;font-size:11px;color:#9ca3af;border-top:1px solid #e5e7eb;padding-top:10px;}
  </style></head><body>
  <h1>SCC Members List (${mode === "active" ? "Active members" : "All members"})</h1>
  <p>Total listed: <strong>${filtered.length}</strong>${mode === "active" ? " · Active = in session and present at least twice in the past 60 days" : ""}</p>
  <table><thead><tr>
    <th>#</th><th>Name</th><th>Phone</th><th>Role</th><th>SCC</th><th>Family</th><th>Status</th><th>Present (60d)</th>
  </tr></thead><tbody>${rows}</tbody></table>
  <div class="footer">Generated: ${new Date().toLocaleString()}</div>
  </body></html>`;
  openPrintWindow(html);
};

const exportAllSccMembersCSV = (members, mode) => {
  const filtered = mode === "active" ? members.filter(isActiveMember) : members;
  const header = ["#", "Name", "Phone", "Role", "SCC", "Family", "Status", "Present (60d)"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = filtered.map((m, i) => [
    i + 1, m.name, m.phone || "", m.role || "", m.group_name || "", m.family_name || "",
    m.in_session === false ? "On Break" : "In Session", m.present_60d ?? 0,
  ].map(esc));
  const csv = [header.map(esc).join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `scc_members_${mode}_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
};

const MemberSubTable = ({ groupId }) => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await fetchSccGroupMembers(groupId);
        if (mounted) setRows(data);
      } catch {
        toast.error("Failed to load SCC members");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [groupId]);

  const columns = useMemo(() => [
    { header: "#", cell: ({ row }) => row.index + 1 },
    { header: "Name", accessorKey: "name" },
    { header: "Phone", accessorKey: "phone", cell: (info) => info.getValue() || "—" },
    { header: "Role", accessorKey: "role" },
    { header: "Family", accessorKey: "family_name", cell: (info) => info.getValue() || "—" },
    { header: "Session", accessorKey: "in_session", cell: (info) => (info.getValue() === false ? "On Break" : "In Session") },
    { header: "Present (60d)", accessorKey: "present_60d", cell: (info) => Number(info.getValue() || 0) },
  ], []);

  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel() });

  if (loading) return <div className={styles.subLoading}>Loading members…</div>;
  if (!rows.length) return <div className={styles.subLoading}>No active members found.</div>;

  return (
    <div className={styles.subTableWrap}>
      <table className={styles.table}>
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((header) => (
                <th key={header.id} className={styles.th}>
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className={styles.tr}>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className={styles.td}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const SccAttendanceOverview = () => {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [printMode, setPrintMode] = useState("all");
  const [printLoading, setPrintLoading] = useState(false);
  const [selectedGroupIds, setSelectedGroupIds] = useState([]);
  const [showGroupPicker, setShowGroupPicker] = useState(false);

  // past attendance lookup
  const [lookupGroup, setLookupGroup] = useState("");
  const [lookupDate, setLookupDate] = useState(new Date().toISOString().split("T")[0]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [allGroups, setAllGroups] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [overview, groups] = await Promise.all([
          fetchSccOverview(),
          fetchAttendanceGroups().catch(() => []),
        ]);
        setData(overview);
        setAllGroups(groups || []);
        setSelectedGroupIds((prev) => prev.length ? prev : (overview || []).map((g) => g.id));
      } catch {
        toast.error("Failed to load SCC attendance overview");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const columns = useMemo(() => [
    {
      id: "expander",
      header: "",
      cell: ({ row }) => (
        <button
          className={styles.expandBtn}
          onClick={() => setExpanded((p) => ({ ...p, [row.original.id]: !p[row.original.id] }))}
          aria-label="Toggle members"
        >
          {expanded[row.original.id] ? "▾" : "▸"}
        </button>
      ),
    },
    { header: "SCC", accessorKey: "name" },
    { header: "Members", accessorKey: "member_count", cell: (info) => Number(info.getValue() || 0) },
    { header: "In Session", accessorKey: "in_session_count", cell: (info) => Number(info.getValue() || 0) },
    {
      header: "Active (60d)",
      accessorKey: "active_60d_count",
      cell: (info) => Number(info.getValue() || 0),
    },
    {
      header: "Last Attendance",
      accessorKey: "last_attendance_date",
      cell: (info) => {
        const v = info.getValue();
        return v ? new Date(v).toLocaleDateString("en-KE", { dateStyle: "medium" }) : "—";
      },
    },
  ], [expanded]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });

  const handlePrintMembers = async (format) => {
    if (!selectedGroupIds.length) {
      toast.error("Select at least one SCC/group");
      return;
    }
    setPrintLoading(true);
    try {
      const members = await fetchSccMembersForPrint();
      const selectedIdSet = new Set(selectedGroupIds.map(String));
      const selectedNames = new Set(
        data.filter((g) => selectedIdSet.has(String(g.id))).map((g) => g.name),
      );
      const filtered = members.filter((m) => {
        if (m.group_id != null) return selectedIdSet.has(String(m.group_id));
        return selectedNames.has(m.group_name);
      });
      if (format === "csv") exportAllSccMembersCSV(filtered, printMode);
      else exportAllSccMembersPDF(filtered, printMode);
    } catch {
      toast.error("Failed to load SCC members for print");
    } finally {
      setPrintLoading(false);
    }
  };

  const handleLookupDownload = async (format) => {
    if (!lookupGroup) return toast.error("Select an SCC");
    if (!lookupDate) return toast.error("Select a date");
    setLookupLoading(true);
    try {
      const group = (allGroups.length ? allGroups : data).find((g) => String(g.id) === String(lookupGroup));
      const [members, attendance, meeting, visitors] = await Promise.all([
        fetchSccGroupMembers(lookupGroup),
        fetchGroupAttendanceByDateAdmin(lookupGroup, lookupDate),
        fetchGroupMeetingAdmin(lookupGroup, lookupDate).catch(() => ({})),
        fetchGroupVisitorsAdmin(lookupGroup, lookupDate).catch(() => []),
      ]);
      const map = {};
      (attendance || []).forEach((a) => { map[a.member_id] = a.status; });
      const enriched = members.map((m) => ({
        ...m,
        attendance: map[m.id] ?? "absent",
        consecutiveAbsence: Number(m.consecutive_absences || 0),
        recentAbsences: Math.max(0, Number(m.absent_60d || 0)),
      }));
      const purpose = meeting?.purpose || "";
      const activities = meeting?.activities || "";
      const name = group?.name || "SCC";
      if (format === "csv") exportSingleCSV(enriched, name, lookupDate, purpose, activities, visitors, { groupType: "scc" });
      else exportSinglePDF(enriched, name, lookupDate, purpose, activities, visitors, { groupType: "scc" });
      if ((attendance || []).length === 0) toast("No attendance records found for this date. Exported member list.", { icon: "ℹ️" });
    } catch (err) {
      toast.error(err.message || "Failed to download attendance");
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div>
          <h3 className={styles.title}>SCC Attendance Overview</h3>
          <p className={styles.sub}>View active SCCs, drill down members, and print attendance records.</p>
        </div>
      </div>

      <div className={styles.controls}>
        <div className={styles.controlGroup}>
          <label className={styles.label}>Print members list</label>
          <div className={styles.controlRow}>
            <select className={styles.select} value={printMode} onChange={(e) => setPrintMode(e.target.value)}>
              <option value="all">All members</option>
              <option value="active">Active only (in session, 2+ presents in 60 days)</option>
            </select>
            <button type="button" className={styles.btn} onClick={() => setShowGroupPicker((v) => !v)}>
              {showGroupPicker ? "Hide SCCs" : `Select SCCs (${selectedGroupIds.length}/${data.length || 0})`}
            </button>
            <button className={styles.btn} onClick={() => handlePrintMembers("csv")} disabled={printLoading}>
              {printLoading ? "…" : "↓ CSV"}
            </button>
            <button className={styles.btnPrimary} onClick={() => handlePrintMembers("pdf")} disabled={printLoading}>
              {printLoading ? "…" : "↓ PDF"}
            </button>
          </div>
          {showGroupPicker && (
            <div className={styles.groupPicker}>
              <div className={styles.groupPickerActions}>
                <button type="button" className={styles.pickAction} onClick={() => setSelectedGroupIds(data.map((g) => g.id))}>All</button>
                <button type="button" className={styles.pickAction} onClick={() => setSelectedGroupIds([])}>None</button>
              </div>
              <div className={styles.groupPickerList}>
                {data.map((g) => {
                  const checked = selectedGroupIds.map(String).includes(String(g.id));
                  return (
                    <label key={g.id} className={styles.groupPickItem}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          setSelectedGroupIds((prev) => {
                            const has = prev.map(String).includes(String(g.id));
                            return has ? prev.filter((id) => String(id) !== String(g.id)) : [...prev, g.id];
                          });
                        }}
                      />
                      <span>{g.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className={styles.controlGroup}>
          <label className={styles.label}>Get past attendance (by group & date)</label>
          <div className={styles.controlRow}>
            <select className={styles.select} value={lookupGroup} onChange={(e) => setLookupGroup(e.target.value)}>
              <option value="">Select group</option>
              {(allGroups.length ? allGroups : data).map((g) => (
                <option key={g.id} value={g.id}>{g.name}{g.type ? ` (${g.type})` : ""}</option>
              ))}
            </select>
            <input className={styles.dateInput} type="date" value={lookupDate} max={new Date().toISOString().split("T")[0]} onChange={(e) => setLookupDate(e.target.value)} />
            <button className={styles.btn} onClick={() => handleLookupDownload("csv")} disabled={lookupLoading}>
              {lookupLoading ? "…" : "↓ CSV"}
            </button>
            <button className={styles.btnPrimary} onClick={() => handleLookupDownload("pdf")} disabled={lookupLoading}>
              {lookupLoading ? "…" : "↓ PDF"}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading SCC overview…</p>
      ) : data.length === 0 ? (
        <p className={styles.muted}>No SCC groups found.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id} className={styles.th}>
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <React.Fragment key={row.id}>
                  <tr className={styles.tr}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className={styles.td}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                  {expanded[row.original.id] && (
                    <tr className={styles.expandRow}>
                      <td className={styles.expandCell} colSpan={columns.length}>
                        <div className={styles.expandInner}>
                          <div className={styles.expandTitle}>Members — {row.original.name}</div>
                          <MemberSubTable groupId={row.original.id} />
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default SccAttendanceOverview;
