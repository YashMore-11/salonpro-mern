const express = require("express");
const router = express.Router();

// Mount routes
router.use("/services", require("./serviceRoutes"));
router.use("/appointments", require("./appointmentRoutes"));

module.exports = router;