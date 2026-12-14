import React, { useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
} from "@tanstack/react-table";
import styles from "./MembersAtRisk.module.css";
import { FaExclamationTriangle, FaSearch, FaCheck } from "react-icons/fa";

const MembersAtRisk = ({ members, onFollowUp, meetingDate, groupType }) => {
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [loadingId, setLoadingId] = useState(null);

  const isSCC = groupType === "scc";

  const atRisk = useMemo(() => members.filter((m) => {
    const missed = m.consecutiveAbsence >= 3;
    const lastFollowUp = m.lastFollowUp ? new Date(m.lastFollowUp) : null;
    const meeting = meetingDate ? new Date(meetingDate) : new Date();
    return missed && (!lastFollowUp || lastFollowUp < meeting);
  }), [members, meetingDate]);

  const filtered = useMemo(() => atRisk.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()),
  ), [atRisk, search]);

  const copyPhone = (id, phone) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };

  const handleClick = async (id) => {
    try {
      setLoadingId(id);
      await onFollowUp(id);
    } finally {
      setLoadingId(null);
    }
  };

  const escapeCsv = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

  const exportCSV = () => {
    const rows = filtered;
    const header = ["#", "Name", "Phone", "Role", ...(isSCC ? ["Family"] : []), "Consecutive Absences", "Absences (Last 60 Days)", "Last Follow Up"];
    const body = rows.map((m, i) => [
      i + 1,
      m.name,
      m.phone || "",
      m.role || "",
      ...(isSCC ? [m.family_name || ""] : []),
      m.consecutiveAbsence ?? 0,
      m.recentAbsences ?? 0,
      m.lastFollowUp ? new Date(m.lastFollowUp).toLocaleDateString("en-KE") : "",
    ].map(escapeCsv));
    const csv = [header.map(escapeCsv).join(","), ...body.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `members_at_risk_${meetingDate || "date"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    const rows = filtered;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
    <title>Members At Risk - ${meetingDate || ""}</title>
    <style>
      @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}}
      body{font-family:'Segoe UI',sans-serif;padding:32px;color:#1c3a3a;margin:0;}
      h1{font-size:20px;font-weight:800;margin:0 0 4px;}
      p{font-size:13px;color:#6b7280;margin:0 0 18px;}
      table{width:100%;border-collapse:collapse;font-size:12px;}
      th{background:#7f1d1d;color:#fff;padding:9px 10px;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.06em;}
      td{padding:8px 10px;border-bottom:1px solid #f3f4f6;}
      .footer{margin-top:24px;font-size:11px;color:#9ca3af;border-top:1px solid #e5e7eb;padding-top:10px;}
    </style></head><body>
    <h1>Members At Risk</h1>
    <p>As at: <strong>${meetingDate || "N/A"}</strong> &nbsp;·&nbsp; Members listed: <strong>${rows.length}</strong></p>
    <table><thead><tr>
      <th>#</th><th>Name</th><th>Phone</th><th>Role</th>${isSCC ? "<th>Family</th>" : ""}<th>Consecutive Absences</th><th>Absences (60d)</th><th>Last Follow Up</th>
    </tr></thead><tbody>
      ${rows.map((m, i) => `<tr style="background:${i % 2 === 0 ? "#fff" : "#fff7f7"}">
        <td>${i + 1}</td>
        <td><strong>${m.name}</strong></td>
        <td>${m.phone || "—"}</td>
        <td>${m.role || "—"}</td>
        ${isSCC ? `<td>${m.family_name || "—"}</td>` : ""}
        <td style="text-align:center;color:#dc2626;font-weight:700">${m.consecutiveAbsence ?? 0}</td>
        <td style="text-align:center">${m.recentAbsences ?? 0}</td>
        <td>${m.lastFollowUp ? new Date(m.lastFollowUp).toLocaleDateString("en-KE") : "—"}</td>
      </tr>`).join("")}
    </tbody></table>
    <div class="footer">Generated: ${new Date().toLocaleString()}</div>
    </body></html>`;
    const win = window.open("", "_blank", "width=1000,height=700");
    if (!win) { alert("Please allow popups for this site and try again."); return; }
    win.document.write(html);
    win.document.close();
    win.onload = () => setTimeout(() => { win.focus(); win.print(); }, 300);
    setTimeout(() => { if (win && !win.closed) { win.focus(); win.print(); } }, 700);
  };

  const columns = useMemo(() => {
    const base = [
      { id: "idx", header: "#", cell: ({ row }) => row.index + 1 },
      { accessorKey: "name", header: "Name", cell: (info) => info.getValue() },
      {
        id: "phone",
        header: "Phone",
        cell: ({ row }) => {
          const m = row.original;
          return m.phone ? (
            <button
              className={`${styles.phoneBtn} ${copiedId === m.id ? styles.phoneCopied : ""}`}
              onClick={() => copyPhone(m.id, m.phone)}
            >
              {copiedId === m.id ? "Copied!" : m.phone}
            </button>
          ) : <span className={styles.phoneEmpty}>—</span>;
        },
      },
      {
        id: "followedUp",
        header: "Followed Up",
        cell: ({ row }) => (
          <button
            className={styles.dismissBtn}
            onClick={() => handleClick(row.original.id)}
            disabled={loadingId === row.original.id}
          >
            {loadingId === row.original.id ? "Saving..." : (<><FaCheck /> Done</>)}
          </button>
        ),
      },
      { accessorKey: "role", header: "Role" },
    ];
    if (isSCC) {
      base.push({
        accessorKey: "family_name",
        header: "Family Name",
        cell: (info) => info.getValue() ? <span className={styles.familyBadge}>{info.getValue()}</span> : <span className={styles.phoneEmpty}>—</span>,
      });
    }
    base.push(
      {
        accessorKey: "consecutiveAbsence",
        header: "Consecutive Absences",
        cell: (info) => <span className={styles.absBadge}>{info.getValue()}</span>,
      },
      {
        accessorKey: "recentAbsences",
        header: "Absences (Last 60 Days)",
        cell: (info) => <span className={styles.absBadgeMuted}>{info.getValue() ?? 0}</span>,
      },
    );
    return base;
  }, [isSCC, copiedId, loadingId]);

  const table = useReactTable({ data: filtered, columns, getCoreRowModel: getCoreRowModel() });
  const colSpan = columns.length;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <FaExclamationTriangle className={styles.icon} />
          <h3 className={styles.title}>
            Members At Risk
            {atRisk.length > 0 && <span className={styles.count}>{atRisk.length}</span>}
          </h3>
        </div>
        {filtered.length > 0 && (
          <div className={styles.exportActions}>
            <button type="button" className={styles.exportBtn} onClick={exportCSV}>↓ CSV</button>
            <button type="button" className={styles.exportBtn} onClick={exportPDF}>↓ PDF</button>
          </div>
        )}
      </div>

      {atRisk.length > 0 && (
        <div className={styles.searchBar}>
          <FaSearch className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search member..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}

      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th key={header.id} className={styles.thCenter}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {atRisk.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className={styles.allClearRow}>
                  ✓ No members at risk — all caught up!
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className={styles.emptyRow}>
                  No members match your search
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className={styles.row}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={styles.tdCenter}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default MembersAtRisk;
