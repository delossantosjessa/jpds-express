const Teacher = require("../models/Teacher");
const TeacherCounter = require("../models/TeacherCounter");

const validId = (id) => /^\d+$/.test(id) && Number(id) > 0;
const fields = (body) => ({ name: body.name.trim(), email: body.email.trim().toLowerCase(), subject: body.subject.trim(), department: body.department.trim() });
const validBody = (body) => typeof body.name === "string" && !!body.name.trim() && typeof body.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) && typeof body.subject === "string" && !!body.subject.trim() && typeof body.department === "string" && !!body.department.trim();

function writeError(error, res, action) {
  if (error.code === 11000) return res.status(409).json({ message: "That email address or teacher ID is already in use." });
  console.error(`Error ${action} teacher:`, error);
  res.status(error.name === "ValidationError" ? 400 : 500).json({ message: `Error ${action} teacher` });
}

async function getTeachers(req, res) {
  try { res.status(200).json(await Teacher.find().sort({ id: 1 }).lean()); }
  catch (error) { console.error("Error retrieving teachers:", error); res.status(500).json({ message: "Error retrieving teachers" }); }
}

async function getTeacher(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid teacher ID" });
  try {
    const teacher = await Teacher.findOne({ id: Number(req.params.id) }).lean();
    if (!teacher) return res.status(404).json({ message: "Teacher not found" });
    res.status(200).json(teacher);
  } catch (error) { console.error("Error retrieving teacher:", error); res.status(500).json({ message: "Error retrieving teacher" }); }
}

async function createTeacher(req, res) {
  if (!validBody(req.body)) return res.status(400).json({ message: "Name, a valid email, subject, and department are required." });
  try {
    const counter = await TeacherCounter.findOneAndUpdate({ _id: "teacherId" }, { $inc: { sequence: 1 } }, { new: true, upsert: true });
    const teacher = await Teacher.create({ id: counter.sequence, ...fields(req.body) });
    res.status(201).json({ message: "Teacher added successfully", teacher });
  } catch (error) { writeError(error, res, "adding"); }
}

async function updateTeacher(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid teacher ID" });
  if (!validBody(req.body)) return res.status(400).json({ message: "Name, a valid email, subject, and department are required." });
  try {
    const teacher = await Teacher.findOne({ id: Number(req.params.id) });
    if (!teacher) return res.status(404).json({ message: "Teacher not found" });
    teacher.set(fields(req.body));
    await teacher.save();
    res.status(200).json({ message: "Teacher updated successfully", teacher });
  } catch (error) { writeError(error, res, "updating"); }
}

async function deleteTeacher(req, res) {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid teacher ID" });
  try {
    const teacher = await Teacher.findOneAndDelete({ id: Number(req.params.id) });
    if (!teacher) return res.status(404).json({ message: "Teacher not found" });
    res.status(204).send();
  } catch (error) { console.error("Error deleting teacher:", error); res.status(500).json({ message: "Error deleting teacher" }); }
}

module.exports = { getTeachers, getTeacher, createTeacher, updateTeacher, deleteTeacher };
