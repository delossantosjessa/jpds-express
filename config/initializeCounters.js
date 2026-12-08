const Student = require("../models/Student");
const StudentCounter = require("../models/StudentCounter");
const Teacher = require("../models/Teacher");
const TeacherCounter = require("../models/TeacherCounter");

async function assignMissingStudentIds() {
  const highestStudent = await Student.findOne({ id: { $type: "number" } })
    .sort({ id: -1 })
    .select({ id: 1 })
    .lean();
  let nextId = (highestStudent?.id || 0) + 1;
  const studentsWithoutId = await Student.find({ id: { $exists: false } })
    .sort({ _id: 1 })
    .select({ _id: 1 })
    .lean();

  for (const student of studentsWithoutId) {
    await Student.updateOne(
      { _id: student._id, id: { $exists: false } },
      { $set: { id: nextId } }
    );
    nextId += 1;
  }

  if (studentsWithoutId.length > 0) {
    console.log(`Assigned numeric IDs to ${studentsWithoutId.length} existing student record(s)`);
  }
}

async function synchronizeCounter(Model, CounterModel, counterId) {
  const highestRecord = await Model.findOne({ id: { $type: "number" } })
    .sort({ id: -1 })
    .select({ id: 1 })
    .lean();

  await CounterModel.findOneAndUpdate(
    { _id: counterId },
    { $set: { sequence: highestRecord?.id || 0 } },
    { upsert: true, new: true }
  );
}

async function initializeCounters() {
  await Student.init();
  await Teacher.init();
  await assignMissingStudentIds();
  await synchronizeCounter(Student, StudentCounter, "studentId");
  await synchronizeCounter(Teacher, TeacherCounter, "teacherId");
}

module.exports = { initializeCounters };
