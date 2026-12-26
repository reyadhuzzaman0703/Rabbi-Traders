const jwt = require("jsonwebtoken");
const User = require("../models/User");

const verifyAndAttachUser = async (token) => {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
        const error = new Error("User account no longer exists.");
        error.statusCode = 401;
        throw error;
    }

    if (!user.isActive) {
        const error = new Error("Your account is inactive.");
        error.statusCode = 403;
        throw error;
    }

    return {
        userId: user._id.toString(),
        _id: user._id,
        role: user.role,
        name: user.name,
        email: user.email,
        phone: user.phone,
        isActive: user.isActive,
    };
};

const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication token is required.",
            });
        }

        const token = authHeader.split(" ")[1];
        req.user = await verifyAndAttachUser(token);

        next();
    } catch (error) {
        const statusCode = error.statusCode || 401;
        const message = error.statusCode
            ? error.message
            : "Invalid or expired authentication token.";

        return res.status(statusCode).json({
            success: false,
            message,
        });
    }
};

const optionalAuthMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            const token = authHeader.split(" ")[1];
            req.user = await verifyAndAttachUser(token);
        }
    } catch {
        // Ignore invalid/expired token on optional-auth routes
    }
    next();
};

module.exports = authMiddleware;
module.exports.optionalAuthMiddleware = optionalAuthMiddleware;
