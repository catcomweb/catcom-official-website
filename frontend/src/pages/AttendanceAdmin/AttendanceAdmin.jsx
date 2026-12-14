import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./AttendanceAdmin.module.css";
import toast from "react-hot-toast";
import { FaSignOutAlt } from "react-icons/fa";

import {
  AttendanceChart,
  AttendanceWidgets,
  MeetingSelector,
  MembersAtRisk,
  MemberManager,
  AttendanceTable,
  Spinner,
  SaveButton,
} from "@/pages/AttendanceAdmin/widgets";

import {
  fetchMembers,
  fetchAttendanceByDate,
  createMember,
  deleteMember,
  markAttendance,
  updateMemberById,
  markMemberFollowUp,
  toggleMemberSession,
} from "@/api/attendance.api";

import { recordSaveTimestamp } from "@/utils/attendanceLock";

const AttendanceAdmin = () => {
  const [members, setMembers] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [meetingDate, setMeetingDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const navigate = useNavigate();
  const group = JSON.parse(localStorage.getItem("attendance_group") || "{}");

  const loadMembers = useCallback(async () => {
    try {
      const data = await fetchMembers();
      setMembers(data.filter((m) => m.status === "active"));
    } catch {
      toast.error("Failed to load members");
    }
  }, []);

  const loadAttendance = useCallback(async (date) => {
    try {
      const data = await fetchAttendanceByDate(date);
      const map = {};
      data.forEach((a) => {
        map[a.member_id] = a.status;
      });
      setAttendance(map);
    } catch {
      toast.error("Failed to load attendance");
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadMembers();
      await loadAttendance(meetingDate);
      setLoading(false);
    };
    init();
  }, []);

  useEffect(() => {
    if (!loading) loadAttendance(meetingDate);
  }, [meetingDate]);

  const membersWithAttendance = members.map((m) => ({
    ...m,
    attendance: attendance[m.id] ?? "absent",
    consecutiveAbsence: Number(m.consecutive_absences) || 0,
    recentAbsences: Number(m.recent_absences) || 0,
    lastFollowUp: m.last_follow_up,
    inSession: m.in_session !== false,
  }));

  const inSessionMembers = membersWithAttendance.filter((m) => m.inSession);

  const updateAttendance = (memberId, status) => {
    setAttendance((prev) => ({ ...prev, [memberId]: status }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all(
        inSessionMembers.map((m) =>
          markAttendance({
            member_id: m.id,
            date: meetingDate,
            status: attendance[m.id] ?? "absent",
          }),
        ),
      );
      recordSaveTimestamp(meetingDate);
      toast.success("Attendance saved");
    } catch {
      toast.error("Failed to save attendance");
    } finally {
      setSaving(false);
    }
  };

  const handleFollowUp = async (id) => {
    try {
      await markMemberFollowUp(id, meetingDate);
      setMembers((prev) =>
        prev.map((m) =>
          m.id === id
            ? { ...m, last_follow_up: meetingDate, consecutive_absences: 0 }
            : m,
        ),
      );
      toast.success("Follow up recorded");
    } catch {
      toast.error("Failed to mark follow up");
    }
  };

  const handleAddMember = async ({ name, phone, role, family_name }) => {
    try {
      const newMember = await createMember({ name, phone, role, family_name });
      setMembers((prev) => [...prev, newMember]);
      setAttendance((prev) => ({ ...prev, [newMember.id]: "absent" }));
      toast.success(`${name} added`);
    } catch {
      toast.error("Failed to add member");
    }
  };

  const handleUpdateMember = async (id, data) => {
    try {
      const updated = await updateMemberById(id, data);
      setMembers((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...updated } : m)),
      );
      toast.success("Member updated");
    } catch {
      toast.error("Failed to update member");
    }
  };

  const handleRemoveMember = async (id) => {
    try {
      await deleteMember(id);
      setMembers((prev) => prev.filter((m) => m.id !== id));
      toast.success("Member removed");
    } catch {
      toast.error("Failed to remove member");
    }
  };

  const handleToggleSession = async (id, in_session) => {
    try {
      const updated = await toggleMemberSession(id, in_session);
      setMembers((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...updated } : m)),
      );
      toast.success(
        in_session ? "Marked as in session" : "Marked as out of session",
      );
    } catch {
      toast.error("Failed to update session status");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("attendance_token");
    localStorage.removeItem("attendance_group");
    navigate("/attendance-login", { replace: true });
    toast.success("Signed out");
  };

  if (loading) return <Spinner />;

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <div className={styles.titleBlock}>
          <span className={styles.eyebrow}>JKUAT CATCOM</span>
          <h1 className={styles.title}>{group.name || "Group"} Attendance</h1>
          {group.type && <span className={styles.typeBadge}>{group.type}</span>}
        </div>

        <div className={styles.topActions}>
          <MeetingSelector
            meetingDate={meetingDate}
            setMeetingDate={setMeetingDate}
          />
          <SaveButton onClick={handleSave} loading={saving} />
          <button className={styles.logoutBtn} onClick={handleLogout}>
            <FaSignOutAlt /> Sign Out
          </button>
        </div>
      </div>

      <AttendanceWidgets members={inSessionMembers} />

      <MembersAtRisk
        members={inSessionMembers}
        onFollowUp={handleFollowUp}
        meetingDate={meetingDate}
        groupType={group.type}
      />

      <div className={styles.splitRow}>
        <AttendanceChart members={inSessionMembers} />
        <MemberManager
          members={membersWithAttendance}
          addMember={handleAddMember}
          removeMember={handleRemoveMember}
          updateMember={handleUpdateMember}
          toggleSession={handleToggleSession}
          groupType={group.type}
        />
      </div>

      <AttendanceTable
        members={inSessionMembers}
        updateAttendance={updateAttendance}
        meetingDate={meetingDate}
        groupName={group.name}
        groupType={group.type}
        onSave={handleSave}
        saving={saving}
      />
    </div>
  );
};

export default AttendanceAdmin;
