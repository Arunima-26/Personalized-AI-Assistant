
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const router = express.Router();

// STUDENT REGISTRATION
router.post("/register", async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            academic_level,
            course,
            learning_preference
        } = req.body;

        // Check required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required"
            });
        }

        // Validate academic class: Class 1 to Class 10
        const allowedClasses = Array.from(
            { length: 10 },
            (_, index) => `Class ${index + 1}`
        );

        if (
            academic_level &&
            !allowedClasses.includes(academic_level)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please select a valid class from Class 1 to Class 10"
            });
        }

        // Check existing email
        const [existing] = await db.execute(
            "SELECT id FROM students WHERE email = ?",
            [email]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save student information
        await db.execute(
            `INSERT INTO students
            (name, email, password, academic_level, course, learning_preference)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [
                name,
                email,
                hashedPassword,
                academic_level || "",
                course || "",
                learning_preference || "Simple explanations"
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Registration successful"
        });

    } catch (error) {
        console.error("Registration Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});

// STUDENT LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // Find student
        const [rows] = await db.execute(
            "SELECT * FROM students WHERE email = ?",
            [email]
        );

        if (rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const student = rows[0];

        // Verify password
        const validPassword = await bcrypt.compare(
            password,
            student.password
        );

        if (!validPassword) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { id: student.id },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        return res.json({
            success: true,
            message: "Login successful",
            token,
            student: {
                id: student.id,
                name: student.name,
                email: student.email,
                academic_level: student.academic_level,
                course: student.course,
                learning_preference: student.learning_preference
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});

module.exports = router;
