const express = require("express");

const {
    getMyProfile,
    updateMyProfile,
    changeMyPassword,
    getAllUsers,
    getUserById,
    updateUserStatus,
    updateUserRole,
} = require("../controllers/UserController");

const authMiddleware = require("../middleware/AuthMiddleware");
const roleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

router.get("/me", authMiddleware, getMyProfile);
router.put("/me", authMiddleware, updateMyProfile);
router.put("/change-password", authMiddleware, changeMyPassword);

// Admin user management
router.get("/", authMiddleware, roleMiddleware("admin"), getAllUsers);
router.get("/:userId", authMiddleware, roleMiddleware("admin"), getUserById);
router.patch("/:userId/status", authMiddleware, roleMiddleware("admin"), updateUserStatus);
router.patch("/:userId/role", authMiddleware, roleMiddleware("admin"), updateUserRole);

module.exports = router;
