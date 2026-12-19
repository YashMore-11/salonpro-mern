const express = require("express");
const router = express.Router();
const { createService, getAllServices, getServiceById, updateService, deleteService, getServiceSummary } = require("../controllers/serviceController");

// Create a service
router.post("/", createService);

// Get all services
router.get("/", getAllServices);

// Get summary stats
router.get("/summary", getServiceSummary);

// Get a service by id
router.get("/:id", getServiceById);

// Update a service
router.put("/:id", updateService);

// Delete a service
router.delete("/:id", deleteService);

module.exports = router;