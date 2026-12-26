const express = require("express");

const {
    createCategory,
    getAllCategories,
    getSubcategories,
    searchCategories,
    updateCategory,
    toggleCategoryStatus,
} = require("../controllers/CategoryController");

const authMiddleware = require("../middleware/AuthMiddleware");
const { optionalAuthMiddleware } = require("../middleware/AuthMiddleware");
const roleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

// Public / optional-admin category browsing
router.get("/", optionalAuthMiddleware, getAllCategories);
router.get("/search", optionalAuthMiddleware, searchCategories);
router.get("/:categoryId/subcategories", optionalAuthMiddleware, getSubcategories);

// Admin only management
router.post("/", authMiddleware, roleMiddleware("admin"), createCategory);
router.put("/:categoryId", authMiddleware, roleMiddleware("admin"), updateCategory);
router.patch("/:categoryId/status", authMiddleware, roleMiddleware("admin"), toggleCategoryStatus);

module.exports = router;
