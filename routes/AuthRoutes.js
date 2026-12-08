const express = require("express");
const authController = require("../controllers/authController");

const router = express.Router();
router.post("/setup", authController.setupAccount);
router.post("/login", authController.login);
router.post("/logout", authController.logout);
module.exports = router;
