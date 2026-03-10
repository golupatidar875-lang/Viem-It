const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const isBcryptHash = (value = "") => /^\$2[aby]\$\d{2}\$/.test(value);

const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    resetPasswordToken: String,
    resetPasswordExpires: Date,
});

// Hash password before saving
UserSchema.pre("save", async function () {
    console.log("Pre-save hook triggered for user:", this.username);
    if (!this.isModified("password")) return;
    if (isBcryptHash(this.password)) return;

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        console.log("Password hashed successfully");
    } catch (error) {
        console.error("Error hashing password:", error);
        throw error;
    }
});

// Method to compare password
UserSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model("User", UserSchema);
