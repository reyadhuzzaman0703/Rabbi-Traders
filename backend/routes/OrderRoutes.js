const express = require("express");
const router = express.Router();

const {
    createOrder,
    getMyOrders,
    getOrderById,
    getOrderInvoice,
    cancelMyOrder,
    getAllOrders,
    updateOrderStatus,
} = require("../controllers/OrderController");

const authMiddleware = require("../middleware/AuthMiddleware");
const roleMiddleware = require("../middleware/RoleMiddleware");

// Customer routes
router.post("/", authMiddleware, createOrder);
router.get("/my-orders", authMiddleware, getMyOrders);
router.get("/:orderId", authMiddleware, getOrderById);
router.get("/:orderId/invoice", authMiddleware, getOrderInvoice);
router.patch("/:orderId/cancel", authMiddleware, cancelMyOrder);

// Admin routes
router.get("/", authMiddleware, roleMiddleware("admin"), getAllOrders);
router.patch("/:orderId/status", authMiddleware, roleMiddleware("admin"), updateOrderStatus);

module.exports = router;
