const mongoose = require("mongoose");

const teacherCounterSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    sequence: { type: Number, required: true, default: 0 },
  },
  { collection: "counters", versionKey: false }
);

module.exports = mongoose.model("TeacherCounter", teacherCounterSchema);
