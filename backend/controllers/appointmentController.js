const Appointment = require("../models/Appointment");
const Service = require("../models/Service");

// Helper to validate request body
function validateAppointment(body) {
  const errors = [];
  if (!body.customerName) errors.push("Customer name is required");
  if (!body.serviceId) errors.push("Service is required");
  if (!body.stylist) errors.push("Stylist name is required");
  if (!body.date) errors.push("Appointment date is required");
  if (!body.timeSlot) errors.push("Time slot is required");
  return errors;
}

// Helper to check slot availability for a stylist
async function isSlotTaken(stylist, date, timeSlot, excludeId = null) {
  const query = { stylist, date, timeSlot };
  if (excludeId) query._id = { $ne: excludeId };
  const existing = await Appointment.findOne(query);
  return Boolean(existing);
}

// @desc Create a new appointment
// @route POST /api/appointments
// @access Public
exports.createAppointment = async (req, res) => {
  try {
    const errors = validateAppointment(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(", ") });
    }

    const { customerName, serviceId, stylist, date, timeSlot, status, notes } = req.body;

    // Verify the referenced service exists
    const service = await Service.findById(serviceId);
    if (!service) {
      return res.status(400).json({ success: false, message: "Referenced service does not exist" });
    }

    // 409 check: prevent double-booking the same stylist at the same date and timeSlot
    if (await isSlotTaken(stylist, date, timeSlot)) {
      return res.status(409).json({
        success: false,
        message: `Stylist "${stylist}" is already booked at ${date} ${timeSlot}`,
      });
    }

    const appointment = await Appointment.create({ customerName, serviceId, stylist, date, timeSlot, status, notes });
    return res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    console.error("Error creating appointment:", error);
    return res.status(500).json({ success: false, message: "Server error while creating appointment" });
  }
};

// @desc Get all appointments
// @route GET /api/appointments
// @access Public
exports.getAllAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find()
      .populate("serviceId", "name price durationMinutes")
      .sort({ date: 1, timeSlot: 1 });
    return res.status(200).json({ success: true, data: appointments });
  } catch (error) {
    console.error("Error fetching appointments:", error);
    return res.status(500).json({ success: false, message: "Server error while fetching appointments" });
  }
};

// @desc Get a single appointment by ID
// @route GET /api/appointments/:id
// @access Public
exports.getAppointmentById = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate(
      "serviceId",
      "name price durationMinutes"
    );
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    return res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    console.error("Error fetching appointment:", error);
    return res.status(500).json({ success: false, message: "Server error while fetching appointment" });
  }
};

// @desc Update an appointment
// @route PUT /api/appointments/:id
// @access Public
exports.updateAppointment = async (req, res) => {
  try {
    const existing = await Appointment.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }

    // If stylist/date/timeSlot are being changed, re-check for conflicts (409)
    const stylist = req.body.stylist ?? existing.stylist;
    const date = req.body.date ?? existing.date;
    const timeSlot = req.body.timeSlot ?? existing.timeSlot;
    if (
      (req.body.stylist !== undefined || req.body.date !== undefined || req.body.timeSlot !== undefined) &&
      (await isSlotTaken(stylist, date, timeSlot, existing._id))
    ) {
      return res.status(409).json({
        success: false,
        message: `Stylist "${stylist}" is already booked at ${date} ${timeSlot}`,
      });
    }

    const appointment = await Appointment.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    return res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    console.error("Error updating appointment:", error);
    return res.status(500).json({ success: false, message: "Server error while updating appointment" });
  }
};

// @desc Delete an appointment
// @route DELETE /api/appointments/:id
// @access Public
exports.deleteAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndDelete(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    return res.status(204).send(); // No Content
  } catch (error) {
    console.error("Error deleting appointment:", error);
    return res.status(500).json({ success: false, message: "Server error while deleting appointment" });
  }
};

// @desc Get summary stats for appointments
// @route GET /api/appointments/summary
// @access Public
exports.getAppointmentSummary = async (req, res) => {
  try {
    const totalCount = await Appointment.countDocuments({});

    const byStatus = await Appointment.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const byStylist = await Appointment.aggregate([
      { $group: { _id: "$stylist", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    const revenue = await Appointment.aggregate([
      {
        $lookup: {
          from: "services",
          localField: "serviceId",
          foreignField: "_id",
          as: "service",
        },
      },
      { $unwind: "$service" },
      { $group: { _id: null, totalRevenue: { $sum: "$service.price" } } },
    ]);

    return res.status(200).json({
      success: true,
      summary: {
        totalAppointments: totalCount,
        byStatus,
        byStylist,
        totalRevenue: revenue.length ? revenue[0].totalRevenue : 0,
      },
    });
  } catch (error) {
    console.error("Error fetching appointment summary:", error);
    return res.status(500).json({ success: false, message: "Server error while fetching summary" });
  }
};