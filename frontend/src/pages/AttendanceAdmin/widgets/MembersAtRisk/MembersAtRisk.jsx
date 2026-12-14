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
        <FaExclamationTriangle className={styles.icon} />
        <h3 className={styles.title}>
          Members At Risk
          {atRisk.length > 0 && <span className={styles.count}>{atRisk.length}</span>}
        </h3>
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
