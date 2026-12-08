const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    passwordHash: { type: String, select: false },
    course: { type: String, required: true },
    yearLevel: { type: Number, required: true },
  },
  { collection: "student" }
);

studentSchema.index({ id: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Student", studentSchema);
