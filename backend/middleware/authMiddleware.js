const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    const token = req.header("Authorization");

    if (!token) {
        return res.status(401).json({ message: "Access Denied. No token provided." });
    }

    try {
        const decoded = jwt.verify(token.replace("Bearer ", ""), process.env.JWT_SECRET || "secretKey");
        req.user = decoded;
        next();
    } catch (_error) {
        res.status(400).json({ message: "Invalid Token" });
    }
};

module.exports = protect;
