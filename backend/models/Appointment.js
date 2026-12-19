const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const AppointmentSchema = new Schema(
  {
    customerName: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
    },
    serviceId: {
      type: Schema.Types.ObjectId,
      ref: "Service",
      required: [true, "Service is required"],
    },
    stylist: {
      type: String,
      required: [true, "Stylist name is required"],
      trim: true,
    },
    date: {
      type: Date,
      required: [true, "Appointment date is required"],
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "completed", "cancelled"],
      default: "pending",
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

// Unique compound index to prevent double-booking the same stylist at the same date and timeSlot
AppointmentSchema.index(
  { stylist: 1, date: 1, timeSlot: 1 },
  { unique: true, name: "unique_stylist_date_timeslot" }
);

// Virtual for formatted date (optional convenience)
AppointmentSchema.virtual("formattedDate").get(function () {
  return this.date.toISOString().split("T")[0];
});

AppointmentSchema.set("toJSON", { virtuals: true });
AppointmentSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Appointment", AppointmentSchema);