const Service = require("../models/Service");

// Helper to validate request body for create/update
function validateService(body) {
  const errors = [];
  if (!body.name) errors.push("Service name is required");
  if (typeof body.price !== "number" || body.price < 0) errors.push("Service price must be a positive number");
  if (typeof body.durationMinutes !== "number" || body.durationMinutes < 1) errors.push("Duration in minutes must be at least 1");
  return errors;
}

// @desc Create a new service
// @route POST /api/services
// @access Public
exports.createService = async (req, res) => {
  try {
    const errors = validateService(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(", ") });
    }

    const service = await Service.create(req.body);
    return res.status(201).json({ success: true, data: service });
  } catch (error) {
    console.error("Error creating service:", error);
    return res.status(500).json({ success: false, message: "Server error while creating service" });
  }
};

// @desc Get all services
// @route GET /api/services
// @access Public
exports.getAllServices = async (req, res) => {
  try {
    const services = await Service.find({ isActive: true });
    return res.status(200).json({ success: true, data: services });
  } catch (error) {
    console.error("Error fetching services:", error);
    return res.status(500).json({ success: false, message: "Server error while fetching services" });
  }
};

// @desc Get a single service by ID
// @route GET /api/services/:id
// @access Public
exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }
    return res.status(200).json({ success: true, data: service });
  } catch (error) {
    console.error("Error fetching service:", error);
    return res.status(500).json({ success: false, message: "Server error while fetching service" });
  }
};

// @desc Update a service
// @route PUT /api/services/:id
// @access Public
exports.updateService = async (req, res) => {
  try {
    const errors = validateService(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, message: errors.join(", ") });
    }

    const service = await Service.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }

    return res.status(200).json({ success: true, data: service });
  } catch (error) {
    console.error("Error updating service:", error);
    return res.status(500).json({ success: false, message: "Server error while updating service" });
  }
};

// @desc Delete a service
// @route DELETE /api/services/:id
// @access Public
exports.deleteService = async (req, res) => {
  try {
    const service = await Service.findByIdAndDelete(req.params.id);
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }
    return res.status(204).send(); // No Content
  } catch (error) {
    console.error("Error deleting service:", error);
    return res.status(500).json({ success: false, message: "Server error while deleting service" });
  }
};

// @desc Get summary stats for services
// @route GET /api/services/summary
// @access Public
exports.getServiceSummary = async (req, res) => {
  try {
    const totalCount = await Service.countDocuments({ isActive: true });
    const avgPrice = await Service.aggregate([
      {
        $match: { isActive: true },
      },
      {
        $group: {
          _id: null,
          avgPrice: { $avg: "$price" },
          totalCount: { $sum: 1 },
        },
      },
    ]);

    const summary = avgPrice.length > 0 ? avgPrice[0] : { avgPrice: 0, totalCount: 0 };
    return res.status(200).json({ success: true, summary });
  } catch (error) {
    console.error("Error fetching service summary:", error);
    return res.status(500).json({ success: false, message: "Server error while fetching summary" });
  }
};