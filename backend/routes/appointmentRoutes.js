const express = require("express");
const router = express.Router();
const {
  createAppointment,
  getAllAppointments,
  getAppointmentSummary,
  getAppointmentById,
  updateAppointment,
  deleteAppointment,
} = require("../controllers/appointmentController");

// Create a new appointment
router.post("/", createAppointment);

// Get all appointments
router.get("/", getAllAppointments);

// Get summary stats
router.get("/summary", getAppointmentSummary);

// Get a single appointment by ID
router.get("/:id", getAppointmentById);

// Update an appointment
router.put("/:id", updateAppointment);

// Delete an appointment
router.delete("/:id", deleteAppointment);

module.exports = router;
