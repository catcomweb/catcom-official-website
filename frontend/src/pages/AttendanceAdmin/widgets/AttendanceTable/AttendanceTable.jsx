import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
} from "@tanstack/react-table";
import styles from "./AttendanceTable.module.css";
import { isLocked } from "@/utils/attendanceLock";
import { exportSingleCSV, exportSinglePDF } from "./utils/attendanceExport";
import {
  fetchMeetingPurpose,
  saveMeetingPurpose,
  fetchVisitorsByDate,
  createVisitor,
  deleteVisitor,
} from "@/api/attendance.api";

import {
  VisitorLog,
  TableToolbar,
  AttendanceRow,
  RangeReportModal,
} from "@/pages/AttendanceAdmin/widgets/AttendanceTable/widgets";
import SaveButton from "@/pages/AttendanceAdmin/widgets/SaveButton/SaveButton";

const AttendanceTable = ({
  members,
  updateAttendance,
  meetingDate,
  groupName,
  groupType,
  onSave,
  saving,
}) => {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [familyFilter, setFamilyFilter] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [showRange, setShowRange] = useState(false);
  const [meetingPurpose, setMeetingPurpose] = useState("");
  const [meetingActivities, setMeetingActivities] = useState("");
  const [purposeSaved, setPurposeSaved] = useState(false);
  const [saveTimer, setSaveTimer] = useState(null);
  const [visitors, setVisitors] = useState([]);
  const [presentOnly, setPresentOnly] = useState(false);

  const locked = isLocked(meetingDate);
  const roles = [...new Set(members.map((m) => m.role))];
  const purposeFilled = !!meetingPurpose.trim();

  useEffect(() => {
    if (!meetingDate) return;
    setMeetingPurpose("");
    setMeetingActivities("");
    setPurposeSaved(false);
    setVisitors([]);

    fetchMeetingPurpose(meetingDate)
      .then((data) => {
        if (data?.purpose) {
          setMeetingPurpose(data.purpose);
          setPurposeSaved(true);
        }
        if (data?.activities) setMeetingActivities(data.activities);
      })
      .catch(() => {});

    fetchVisitorsByDate(meetingDate)
      .then(setVisitors)
      .catch(() => {});
  }, [meetingDate]);

  const persistPurpose = useCallback(
    (purpose, activities) => {
      if (!meetingDate || !purpose.trim()) return;
      if (saveTimer) clearTimeout(saveTimer);
      const t = setTimeout(async () => {
        try {
          await saveMeetingPurpose({ date: meetingDate, purpose, activities });
          setPurposeSaved(true);
        } catch {}
      }, 800);
      setSaveTimer(t);
    },
    [meetingDate, saveTimer],
  );

  const handlePurposeChange = (val) => {
    setMeetingPurpose(val);
    setPurposeSaved(false);
    persistPurpose(val, meetingActivities);
  };

  const handleActivitiesChange = (val) => {
    setMeetingActivities(val);
    setPurposeSaved(false);
    persistPurpose(meetingPurpose, val);
  };
  const handleAddVisitor = async ({ name, phone, type }) => {
    const saved = await createVisitor({ date: meetingDate, name, phone, type });
    setVisitors((prev) => [...prev, saved]);
  };

  const handleRemoveVisitor = async (id) => {
    await deleteVisitor(id);
    setVisitors((prev) => prev.filter((v) => v.id !== id));
  };

  const handleUpdateAttendance = (id, status) => {
    if (!purposeFilled) return;
    updateAttendance(id, status);
  };

  const filteredMembers = members
    .filter((m) => {
      const matchName = m.name.toLowerCase().includes(search.toLowerCase());
      const matchRole = roleFilter ? m.role === roleFilter : true;
      const matchFamily = familyFilter
        ? (m.family_name || "")
            .toLowerCase()
            .includes(familyFilter.toLowerCase())
        : true;
      return matchName && matchRole && matchFamily;
    })
    .sort((a, b) => {
      const ra = a.recentAbsences ?? 0;
      const rb = b.recentAbsences ?? 0;
      if (ra !== rb) return ra - rb;
      const ca = a.consecutiveAbsence ?? 0;
      const cb = b.consecutiveAbsence ?? 0;
      if (ca !== cb) return ca - cb;
      return a.name.localeCompare(b.name);
    });

  const exportMembers = presentOnly
    ? filteredMembers.filter((m) => m.attendance === "present")
    : filteredMembers;

  const columns = useMemo(() => {
    const base = [
      { id: "idx", header: "#" },
      { accessorKey: "name", header: "Name" },
      { id: "mark", header: "Mark Attendance" },
      { id: "phone", header: "Phone" },
      { accessorKey: "role", header: "Role" },
    ];
    if (groupType === "scc") base.push({ accessorKey: "family_name", header: "Family" });
    base.push(
      { id: "status", header: "Status" },
      { id: "consecutive", header: "Consecutive Absences" },
      { id: "recent", header: "Absences in Last 60 Days" },
    );
    return base;
  }, [groupType]);

  const table = useReactTable({
    data: filteredMembers,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const copyPhone = (id, phone) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    });
  };

  if (members.length === 0) {
    return (
      <div className={styles.empty}>
        No members yet. Add members using the panel above.
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      {showRange && (
        <RangeReportModal
          groupName={groupName}
          onClose={() => setShowRange(false)}
        />
      )}

      <TableToolbar
        search={search}
        onSearchChange={setSearch}
        roleFilter={roleFilter}
        onRoleFilterChange={setRoleFilter}
        roles={roles}
        onDownloadCSV={() =>
          exportSingleCSV(
            exportMembers,
            groupName,
            meetingDate,
            meetingPurpose,
            meetingActivities,
            visitors,
            { presentOnly, groupType },
          )
        }
        onDownloadPDF={() =>
          exportSinglePDF(
            exportMembers,
            groupName,
            meetingDate,
            meetingPurpose,
            meetingActivities,
            visitors,
            { presentOnly, groupType },
          )
        }
        onShowRange={() => setShowRange(true)}
        locked={locked}
        groupName={groupName}
        meetingDate={meetingDate}
        familyFilter={familyFilter}
        onFamilyFilterChange={setFamilyFilter}
        groupType={groupType}
        meetingPurpose={meetingPurpose}
        onMeetingPurposeChange={handlePurposeChange}
        meetingActivities={meetingActivities}
        onMeetingActivitiesChange={handleActivitiesChange}
        purposeSaved={purposeSaved}
        presentOnly={presentOnly}
        onPresentOnlyChange={setPresentOnly}
      />

      {purposeFilled && (
        <div className={styles.visitorLogWrapper}>
          <VisitorLog
            visitors={visitors}
            onAdd={handleAddVisitor}
            onRemove={handleRemoveVisitor}
          />
        </div>
      )}

      {!purposeFilled && !locked && (
        <div className={styles.purposeGate}>
          ☝ Fill in the <strong>Purpose of Meeting</strong> above before marking
          attendance.
        </div>
      )}

      <div
        className={`${styles.tableScroll} ${!purposeFilled && !locked ? styles.tableBlurred : ""}`}
      >
        <table className={styles.table}>
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className={styles.headerRow}>
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className={styles.th}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row, idx) => (
              <AttendanceRow
                key={row.original.id}
                member={row.original}
                idx={idx}
                locked={locked || !purposeFilled}
                meetingDate={meetingDate}
                copiedId={copiedId}
                onCopyPhone={copyPhone}
                onUpdateAttendance={handleUpdateAttendance}
                groupType={groupType}
              />
            ))}
          </tbody>
        </table>
      </div>

      {onSave && !locked && (
        <div className={styles.bottomBar}>
          <span className={styles.bottomMeta}>
            {filteredMembers.filter((m) => m.attendance === "present").length} present · {filteredMembers.length} members
          </span>
          <SaveButton onClick={onSave} loading={saving} />
        </div>
      )}
    </div>
  );
};

export default AttendanceTable;
