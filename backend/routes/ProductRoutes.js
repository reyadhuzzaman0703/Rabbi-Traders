const express = require("express");

const {
    createProduct,
    getAllProducts,
    getProductById,
    getBrands,
    updateProduct,
    toggleProductStatus,
    deleteProduct,
} = require("../controllers/ProductController");

const authMiddleware = require("../middleware/AuthMiddleware");
const { optionalAuthMiddleware } = require("../middleware/AuthMiddleware");
const roleMiddleware = require("../middleware/RoleMiddleware");

const router = express.Router();

// Public / optional-admin catalogue routes
router.get("/", optionalAuthMiddleware, getAllProducts);
router.get("/brands", getBrands);
router.get("/:idOrSlug", optionalAuthMiddleware, getProductById);

// Admin only management
router.post("/", authMiddleware, roleMiddleware("admin"), createProduct);
router.put("/:productId", authMiddleware, roleMiddleware("admin"), updateProduct);
router.patch("/:productId/status", authMiddleware, roleMiddleware("admin"), toggleProductStatus);
router.delete("/:productId", authMiddleware, roleMiddleware("admin"), deleteProduct);

module.exports = router;
