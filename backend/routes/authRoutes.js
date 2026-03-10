const express = require("express");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");
const { sendEmail } = require("../utils/email");
const router = express.Router();

const isValidEmail = (email = "") => /\S+@\S+\.\S+/.test(email);
const isStrongPassword = (password = "") => {
  // Require a minimum of 8 characters, at least one uppercase, one lowercase, one number, and one special character
  // eslint-disable-next-line no-useless-escape
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()\[\]{};:\"'\\|,.<>\/\?`~_+-=]).{8,}$/.test(password);
};

const isBcryptHash = (value = "") => /^\$2[aby]\$\d{2}\$/.test(value);

// Signup Route
router.post("/signup", async (req, res) => {
    console.log("Signup Request:", req.body);
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({ message: "Please provide username, email, and password." });
    }

    if (!isValidEmail(email)) {
        return res.status(400).json({ message: "Please provide a valid email address." });
    }

    if (!isStrongPassword(password)) {
        return res.status(400).json({
            message:
                "Password must be at least 8 characters long and include uppercase, lowercase, number, and symbol.",
        });
    }

    try {
        const userExists = await User.findOne({ email });
        if (userExists) return res.status(400).json({ message: "User already exists" });

        const user = await User.create({ username, email, password });

        const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || "secretKey", { expiresIn: "1h" });

        res.status(201).json({ token, user: { id: user._id, username: user.username, email: user.email } });
    } catch (error) {
        console.error("Signup Error:", error);
        res.status(500).json({
            code: "AUTH_SIGNUP_ERROR",
            message: "Unable to complete signup right now. Please try again."
        });
    }
});

// Login Route
router.post("/login", async (req, res) => {
    console.log("Login Request:", req.body);
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: "User not registered. Please Sign Up first." });

        let isMatch = false;
        if (isBcryptHash(user.password)) {
            isMatch = await user.matchPassword(password);
        } else {
            isMatch = password === user.password;
            if (isMatch) {
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash(password, salt);
                await User.updateOne({ _id: user._id }, { password: hashedPassword });
            }
        }

        if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

        const token = jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET || "secretKey", { expiresIn: "1h" });

        res.json({ token, user: { id: user._id, username: user.username, email: user.email } });
    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({
            code: "AUTH_LOGIN_ERROR",
            message: "Unable to login right now. Please try again."
        });
    }
});

// Forgot password (sends reset link)
router.post("/forgot-password", async (req, res) => {
    const { email } = req.body;
    if (!email || !isValidEmail(email)) {
        return res.status(400).json({ message: "Please provide a valid email address." });
    }

    const includeResetUrl =
        process.env.NODE_ENV !== "production" ||
        process.env.DEBUG_RESET_URL === "true";

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.json({
                message: "If an account exists, you will receive reset instructions shortly.",
            });
        }

        const token = crypto.randomBytes(20).toString("hex");
        user.resetPasswordToken = token;
        user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
        await user.save();

        const appUrl = process.env.APP_URL || "http://localhost:5173";
        const resetUrl = `${appUrl.replace(/\/$/, "")}/reset-password?token=${token}`;

        await sendEmail({
            to: user.email,
            subject: "Fun Digit Game - Password Reset",
            text: `You requested a password reset. Use this link to reset your password:\n\n${resetUrl}\n\nIf you did not request this, just ignore this email.`,
        });

        const response = {
            message: "If an account exists, you will receive reset instructions shortly.",
        };

        if (includeResetUrl) {
            response.resetUrl = resetUrl;
        }

        res.json(response);
    } catch (error) {
        console.error("Forgot Password Error:", error);
        res.status(500).json({
            code: "AUTH_FORGOT_PASSWORD_ERROR",
            message: "Unable to process request right now. Please try again later."
        });
    }
});

// Reset password
router.post("/reset-password", async (req, res) => {
    const { token, password } = req.body;
    if (!token || !password) {
        return res.status(400).json({ message: "Token and new password are required." });
    }

    if (!isStrongPassword(password)) {
        return res.status(400).json({
            message:
                "Password must be at least 8 characters long and include uppercase, lowercase, number, and symbol.",
        });
    }

    try {
        const user = await User.findOne({
            resetPasswordToken: token,
            resetPasswordExpires: { $gt: Date.now() },
        });

        if (!user) {
            return res.status(400).json({ message: "Invalid or expired reset token." });
        }

        user.password = password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        res.json({ message: "Password reset successful. You can now log in with your new password." });
    } catch (error) {
        console.error("Reset Password Error:", error);
        res.status(500).json({
            code: "AUTH_RESET_PASSWORD_ERROR",
            message: "Unable to reset password right now. Please try again later."
        });
    }
});

module.exports = router;
