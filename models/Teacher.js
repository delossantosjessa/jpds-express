const mongoose = require("mongoose");

const teacherSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, select: false },
    subject: { type: String, required: true, trim: true },
    department: { type: String, required: true, trim: true },
  },
  { collection: "teacher" }
);

teacherSchema.index({ id: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Teacher", teacherSchema);
