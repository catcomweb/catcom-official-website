import * as Service from "../services/attendance.service.js";

export const getGroups = async (req, res, next) => {
  try {
    res.json(await Service.getAllGroups());
  } catch (err) {
    next(err);
  }
};

export const getGroup = async (req, res, next) => {
  try {
    res.json(await Service.getGroupById(req.params.id));
  } catch (err) {
    next(err);
  }
};

export const createGroup = async (req, res, next) => {
  try {
    res.status(201).json(await Service.createGroup(req.body));
  } catch (err) {
    next(err);
  }
};

export const updateGroup = async (req, res, next) => {
  try {
    res.json(await Service.updateGroup({ id: req.params.id, ...req.body }));
  } catch (err) {
    next(err);
  }
};

export const deleteGroup = async (req, res, next) => {
  try {
    await Service.deleteGroup(req.params.id);
    res.json({ message: "Group deleted" });
  } catch (err) {
    next(err);
  }
};

export const getGroupAdmin = async (req, res, next) => {
  try {
    res.json(await Service.getGroupAdmin(req.params.group_id));
  } catch (err) {
    next(err);
  }
};

export const createGroupAdmin = async (req, res, next) => {
  try {
    res.status(201).json(
      await Service.createGroupAdmin({
        group_id: req.params.group_id,
        email: req.body.email,
        password: req.body.password,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const updateGroupAdminPassword = async (req, res, next) => {
  try {
    res.json(
      await Service.updateGroupAdminPassword({
        group_id: req.params.group_id,
        password: req.body.password,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const deleteGroupAdmin = async (req, res, next) => {
  try {
    await Service.deleteGroupAdmin(req.params.group_id);
    res.json({ message: "Admin account deleted" });
  } catch (err) {
    next(err);
  }
};

export const loginGroupAdmin = async (req, res, next) => {
  try {
    const result = await Service.loginGroupAdmin(req.body);
    res.json(result);
  } catch (err) {
    res.status(401).json({ message: err.message });
  }
};

export const getMembers = async (req, res, next) => {
  try {
    res.json(await Service.getMembersByGroup(req.user.group_id));
  } catch (err) {
    next(err);
  }
};

export const createMember = async (req, res, next) => {
  try {
    res
      .status(201)
      .json(
        await Service.addMember({ group_id: req.user.group_id, ...req.body }),
      );
  } catch (err) {
    next(err);
  }
};

export const updateMember = async (req, res, next) => {
  try {
    res.json(
      await Service.updateMember({
        id: req.params.id,
        group_id: req.user.group_id,
        ...req.body,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const deleteMember = async (req, res, next) => {
  try {
    res.json(
      await Service.removeMember({
        id: req.params.id,
        group_id: req.user.group_id,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const getAttendance = async (req, res, next) => {
  try {
    res.json(
      await Service.getAttendanceByDate({
        group_id: req.user.group_id,
        date: req.params.date,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const upsertAttendance = async (req, res, next) => {
  try {
    res.json(
      await Service.markAttendance({
        group_id: req.user.group_id,
        ...req.body,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const markFollowUp = async (req, res, next) => {
  try {
    res.json(
      await Service.markMemberFollowUp({
        id: req.params.id,
        group_id: req.user.group_id,
        meetingDate: req.body.meetingDate,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const getAttendanceRange = async (req, res, next) => {
  try {
    const { start, end } = req.query;
    res.json(
      await Service.getAttendanceByRange({
        group_id: req.user.group_id,
        startDate: start,
        endDate: end,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const getMeetingPurposeHandler = async (req, res, next) => {
  try {
    const result = await Service.getMeetingPurpose({
      group_id: req.user.group_id,
      date: req.params.date,
    });
    res.json(result || { purpose: "", activities: "" });
  } catch (err) {
    next(err);
  }
};

export const upsertMeetingPurposeHandler = async (req, res, next) => {
  try {
    const result = await Service.upsertMeetingPurpose({
      group_id: req.user.group_id,
      date: req.body.date,
      purpose: req.body.purpose,
      activities: req.body.activities,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
};

export const getVisitors = async (req, res, next) => {
  try {
    res.json(
      await Service.getVisitorsByDate({
        group_id: req.user.group_id,
        date: req.params.date,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const createVisitor = async (req, res, next) => {
  try {
    res.status(201).json(
      await Service.addVisitor({
        group_id: req.user.group_id,
        ...req.body,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const deleteVisitor = async (req, res, next) => {
  try {
    await Service.removeVisitor({
      id: req.params.id,
      group_id: req.user.group_id,
    });
    res.json({ message: "Visitor removed" });
  } catch (err) {
    next(err);
  }
};

export const getSccOverview = async (req, res, next) => {
  try {
    res.json(await Service.getSccOverview());
  } catch (err) {
    next(err);
  }
};

export const getSccGroupMembers = async (req, res, next) => {
  try {
    res.json(await Service.getSccGroupMembers(req.params.group_id));
  } catch (err) {
    next(err);
  }
};

export const getAllSccMembersForPrint = async (req, res, next) => {
  try {
    res.json(await Service.getAllSccMembersForPrint());
  } catch (err) {
    next(err);
  }
};

export const getAttendanceDatesAdmin = async (req, res, next) => {
  try {
    res.json(await Service.getAttendanceDates(req.params.group_id));
  } catch (err) {
    next(err);
  }
};

export const getMembersAdmin = async (req, res, next) => {
  try {
    res.json(await Service.getMembersByGroupAdmin(req.params.group_id));
  } catch (err) {
    next(err);
  }
};

export const getAttendanceAdmin = async (req, res, next) => {
  try {
    res.json(
      await Service.getAttendanceByDateAdmin({
        group_id: req.params.group_id,
        date: req.params.date,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const getAttendanceRangeAdmin = async (req, res, next) => {
  try {
    const { start, end } = req.query;
    res.json(
      await Service.getAttendanceByRangeAdmin({
        group_id: req.params.group_id,
        startDate: start,
        endDate: end,
      }),
    );
  } catch (err) {
    next(err);
  }
};

export const getMeetingPurposeAdmin = async (req, res, next) => {
  try {
    const result = await Service.getMeetingPurposeAdmin({
      group_id: req.params.group_id,
      date: req.params.date,
    });
    res.json(result || { purpose: "", activities: "" });
  } catch (err) {
    next(err);
  }
};

export const getVisitorsAdmin = async (req, res, next) => {
  try {
    res.json(
      await Service.getVisitorsByDateAdmin({
        group_id: req.params.group_id,
        date: req.params.date,
      }),
    );
  } catch (err) {
    next(err);
  }
};

