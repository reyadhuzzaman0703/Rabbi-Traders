const express = require("express");
const router = express.Router();

const {
    getPaymentConfig,
    submitPayment,
    getOrderPayments,
    getAllPayments,
    verifyPayment,
} = require("../controllers/PaymentController");

const authMiddleware = require("../middleware/AuthMiddleware");
const roleMiddleware = require("../middleware/RoleMiddleware");

router.get("/config", getPaymentConfig);
router.post("/submit", authMiddleware, submitPayment);
router.get("/order/:orderId", authMiddleware, getOrderPayments);

// Admin routes
router.get("/", authMiddleware, roleMiddleware("admin"), getAllPayments);
router.patch("/:paymentId/verify", authMiddleware, roleMiddleware("admin"), verifyPayment);

module.exports = router;
