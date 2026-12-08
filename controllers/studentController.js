const Student = require("../models/Student");
const StudentCounter = require("../models/StudentCounter");

const validId = (id) => /^\d+$/.test(id) && Number(id) > 0;

async function getStudents(req, res) {
  try {
    res.status(200).json(await Student.find().sort({ id: 1 }).lean());
  } catch (error) {
    console.error("Error retrieving students:", error);
    res.status(500).json({ message: "Error retrieving students" });
  }
}

async function getStudent(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid student ID" });
  try {
    const student = await Student.findOne({ id: Number(req.params.id) }).lean();
    if (!student) return res.status(404).json({ message: "Student not found" });
    res.status(200).json(student);
  } catch (error) {
    console.error("Error retrieving student:", error);
    res.status(500).json({ message: "Error retrieving student" });
  }
}

function validateStudent(body) {
  const { name, email, course, yearLevel } = body;
  return typeof name === "string" && name.trim() &&
    typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    typeof course === "string" && course.trim() &&
    Number.isInteger(yearLevel) && yearLevel >= 1;
}

function studentFields(body) {
  return { name: body.name.trim(), email: body.email.trim().toLowerCase(), course: body.course.trim(), yearLevel: body.yearLevel };
}

function handleWriteError(error, res, action) {
  if (error.code === 11000) {
    const field = error.keyPattern?.id ? "student ID" : "email address";
    return res.status(409).json({ message: `That ${field} is already in use.` });
  }
  console.error(`Error ${action} student:`, error);
  return res.status(error.name === "ValidationError" ? 400 : 500).json({ message: `Error ${action} student` });
}

async function createStudent(req, res) {
  if (!validateStudent(req.body)) return res.status(400).json({ message: "Name, a valid email, course, and a valid yearLevel are required." });
  try {
    const counter = await StudentCounter.findOneAndUpdate({ _id: "studentId" }, { $inc: { sequence: 1 } }, { new: true, upsert: true });
    const student = await Student.create({ id: counter.sequence, ...studentFields(req.body) });
    res.status(201).json({ message: "Student added successfully", student });
  } catch (error) { handleWriteError(error, res, "adding"); }
}

async function updateStudent(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid student ID" });
  if (!validateStudent(req.body)) return res.status(400).json({ message: "Name, a valid email, course, and a valid yearLevel are required." });
  try {
    const student = await Student.findOne({ id: Number(req.params.id) });
    if (!student) return res.status(404).json({ message: "Student not found" });
    student.set(studentFields(req.body));
    await student.save();
    res.status(200).json({ message: "Student updated successfully", student });
  } catch (error) { handleWriteError(error, res, "updating"); }
}

async function deleteStudent(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid student ID" });
  try {
    const student = await Student.findOneAndDelete({ id: Number(req.params.id) });
    if (!student) return res.status(404).json({ message: "Student not found" });
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting student:", error);
    res.status(500).json({ message: "Error deleting student" });
  }
}

module.exports = { getStudents, getStudent, createStudent, updateStudent, deleteStudent };
