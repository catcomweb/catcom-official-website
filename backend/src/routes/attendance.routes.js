import express from "express";
import * as C from "../controllers/attendance.controller.js";
import { authenticateToken } from "../middleware/auth.middleware.js";
import { verifyGroupAdmin } from "../middleware/groupAdmin.middleware.js";

const router = express.Router();

router.post("/attendance/login", C.loginGroupAdmin);
router.get("/attendance/groups", C.getGroups);

router.get("/attendance/admin/scc-overview", authenticateToken, C.getSccOverview);
router.get("/attendance/admin/scc-members", authenticateToken, C.getAllSccMembersForPrint);
router.get("/attendance/admin/groups/:group_id/members", authenticateToken, C.getMembersAdmin);
router.get("/attendance/admin/groups/:group_id/records/dates", authenticateToken, C.getAttendanceDatesAdmin);
router.get("/attendance/admin/groups/:group_id/records/range", authenticateToken, C.getAttendanceRangeAdmin);
router.get("/attendance/admin/groups/:group_id/records/:date", authenticateToken, C.getAttendanceAdmin);
router.get("/attendance/admin/groups/:group_id/meetings/:date", authenticateToken, C.getMeetingPurposeAdmin);
router.get("/attendance/admin/groups/:group_id/visitors/:date", authenticateToken, C.getVisitorsAdmin);
router.get("/attendance/admin/groups/:group_id/scc-members", authenticateToken, C.getSccGroupMembers);

router.get("/attendance/admin/scc-overview", authenticateToken, C.getSccOverview);
router.get("/attendance/admin/scc-members", authenticateToken, C.getAllSccMembersForPrint);
router.get("/attendance/admin/groups/:group_id/members", authenticateToken, C.getMembersAdmin);
router.get("/attendance/admin/groups/:group_id/records/dates", authenticateToken, C.getAttendanceDatesAdmin);
router.get("/attendance/admin/groups/:group_id/records/range", authenticateToken, C.getAttendanceRangeAdmin);
router.get("/attendance/admin/groups/:group_id/records/:date", authenticateToken, C.getAttendanceAdmin);
router.get("/attendance/admin/groups/:group_id/meetings/:date", authenticateToken, C.getMeetingPurposeAdmin);
router.get("/attendance/admin/groups/:group_id/visitors/:date", authenticateToken, C.getVisitorsAdmin);
router.get("/attendance/admin/groups/:group_id/scc-members", authenticateToken, C.getSccGroupMembers);

router.post("/attendance/groups", authenticateToken, C.createGroup);
router.put("/attendance/groups/:id", authenticateToken, C.updateGroup);
router.delete("/attendance/groups/:id", authenticateToken, C.deleteGroup);
router.get(
  "/attendance/groups/:group_id/admin",
  authenticateToken,
  C.getGroupAdmin,
);
router.post(
  "/attendance/groups/:group_id/admin",
  authenticateToken,
  C.createGroupAdmin,
);
router.put(
  "/attendance/groups/:group_id/admin",
  authenticateToken,
  C.updateGroupAdminPassword,
);
router.delete(
  "/attendance/groups/:group_id/admin",
  authenticateToken,
  C.deleteGroupAdmin,
);

router.get("/attendance/members", verifyGroupAdmin, C.getMembers);
router.post("/attendance/members", verifyGroupAdmin, C.createMember);
router.put("/attendance/members/:id", verifyGroupAdmin, C.updateMember);
router.put(
  "/attendance/members/:id/follow-up",
  verifyGroupAdmin,
  C.markFollowUp,
);
router.delete("/attendance/members/:id", verifyGroupAdmin, C.deleteMember);

router.get(
  "/attendance/meetings/:date",
  verifyGroupAdmin,
  C.getMeetingPurposeHandler,
);
router.post(
  "/attendance/meetings",
  verifyGroupAdmin,
  C.upsertMeetingPurposeHandler,
);

router.get("/attendance/records/range", verifyGroupAdmin, C.getAttendanceRange);
router.get("/attendance/records/:date", verifyGroupAdmin, C.getAttendance);
router.post("/attendance/records", verifyGroupAdmin, C.upsertAttendance);

router.get("/attendance/visitors/:date", verifyGroupAdmin, C.getVisitors);
router.post("/attendance/visitors", verifyGroupAdmin, C.createVisitor);
router.delete("/attendance/visitors/:id", verifyGroupAdmin, C.deleteVisitor);

export default router;
