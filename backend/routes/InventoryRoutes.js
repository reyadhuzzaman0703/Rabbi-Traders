const express = require("express");
const router = express.Router();

const {
    getInventorySummary,
    updateProductStock,
    getInventoryLogs,
} = require("../controllers/InventoryController");

const authMiddleware = require("../middleware/AuthMiddleware");
const roleMiddleware = require("../middleware/RoleMiddleware");

router.get("/summary", authMiddleware, roleMiddleware("admin"), getInventorySummary);
router.get("/logs", authMiddleware, roleMiddleware("admin"), getInventoryLogs);
router.patch("/:productId/stock", authMiddleware, roleMiddleware("admin"), updateProductStock);

module.exports = router;
