const mongoose = require("mongoose");
const Payment = require("../models/Payment");
const Order = require("../models/Order");
const { normalizeBangladeshiPhone } = require("../utils/phone");

const getPaymentConfig = async (req, res) => {
    res.status(200).json({
        success: true,
        config: {
            bkash: {
                enabled: true,
                accountNumber: process.env.BKASH_MERCHANT_NUMBER || "01700-000000",
                accountType: "Merchant / Personal",
                instructions: "Send money or scan bKash QR, then submit your Transaction ID below for verification.",
            },
            nagad: {
                enabled: true,
                accountNumber: process.env.NAGAD_MERCHANT_NUMBER || "01700-000000",
                accountType: "Merchant / Personal",
                instructions: "Send money or scan Nagad QR, then submit your Transaction ID below for verification.",
            },
            bankTransfer: {
                enabled: true,
                bankName: process.env.BANK_NAME || "Dutch-Bangla Bank PLC",
                accountName: process.env.BANK_ACCOUNT_NAME || "Rabbi Traders",
                accountNumber: process.env.BANK_ACCOUNT_NUMBER || "000-000-0000000",
                branch: process.env.BANK_BRANCH || "Main Branch",
                instructions: "Transfer the exact order total and submit the bank reference number.",
            },
            cashOnDelivery: {
                enabled: true,
                instructions: "Pay in cash upon delivery. Verification is completed at delivery.",
            },
        },
    });
};

const submitPayment = async (req, res) => {
    try {
        const { orderId, method, senderNumber, transactionId, reference, screenshotUrl } = req.body;

        if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Valid order ID is required.",
            });
        }

        if (!["bkash", "nagad", "bank_transfer"].includes(method)) {
            return res.status(400).json({
                success: false,
                message: "Payment submission is only required for bKash, Nagad, or Bank Transfer.",
            });
        }

        if (!transactionId || !transactionId.trim()) {
            return res.status(400).json({
                success: false,
                message: "Transaction ID is required.",
            });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found.",
            });
        }

        if (order.customer.toString() !== req.user.userId) {
            return res.status(403).json({
                success: false,
                message: "You can only submit payment for your own order.",
            });
        }

        if (order.orderStatus === "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cannot submit payment for a cancelled order.",
            });
        }

        if (order.paymentStatus === "paid" || order.paymentStatus === "verified") {
            return res.status(400).json({
                success: false,
                message: "This order is already paid and verified.",
            });
        }

        const cleanedTxn = transactionId.trim();
        const duplicateTxn = await Payment.findOne({
            transactionId: cleanedTxn,
            method,
            status: { $ne: "rejected" },
        }).lean();

        if (duplicateTxn) {
            return res.status(409).json({
                success: false,
                message: "This Transaction ID has already been submitted.",
            });
        }

        const payment = await Payment.create({
            order: order._id,
            customer: req.user.userId,
            method,
            amount: order.total,
            senderNumber: senderNumber ? normalizeBangladeshiPhone(senderNumber) || senderNumber.trim() : undefined,
            transactionId: cleanedTxn,
            reference: reference?.trim(),
            screenshotUrl: screenshotUrl?.trim(),
            status: "submitted",
        });

        order.paymentMethod = method;
        order.paymentStatus = "submitted";
        order.statusHistory.push({
            status: order.orderStatus,
            note: `Customer submitted ${method.toUpperCase()} payment (Txn: ${cleanedTxn}) - awaiting verification`,
            updatedBy: req.user.userId,
        });
        await order.save();

        res.status(201).json({
            success: true,
            message: "Payment submitted for verification. Your order will be marked paid once verified by admin.",
            payment,
        });
    } catch (error) {
        console.error("Submit Payment Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while submitting payment.",
        });
    }
};

const getOrderPayments = async (req, res) => {
    try {
        const { orderId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID.",
            });
        }

        const order = await Order.findById(orderId).select("customer").lean();
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found.",
            });
        }

        if (order.customer.toString() !== req.user.userId && req.user.role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Permission denied.",
            });
        }

        const payments = await Payment.find({ order: orderId }).sort({ createdAt: -1 }).lean();
        res.status(200).json({
            success: true,
            payments,
        });
    } catch (error) {
        console.error("Get Order Payments Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching payments.",
        });
    }
};

const getAllPayments = async (req, res) => {
    try {
        const { status, method, page = 1, limit = 20 } = req.query;
        const filter = {};
        if (status) filter.status = status;
        if (method) filter.method = method;

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [payments, total] = await Promise.all([
            Payment.find(filter)
                .populate("order", "orderNumber total orderStatus paymentStatus")
                .populate("customer", "name phone")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Payment.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: payments.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            payments,
        });
    } catch (error) {
        console.error("Get All Payments Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching payments.",
        });
    }
};

const verifyPayment = async (req, res) => {
    try {
        const { paymentId } = req.params;
        const { action, adminNote } = req.body;

        if (!mongoose.Types.ObjectId.isValid(paymentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment ID.",
            });
        }

        if (!["verify", "reject"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Action must be 'verify' or 'reject'.",
            });
        }

        const payment = await Payment.findById(paymentId);
        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment record not found.",
            });
        }

        const order = await Order.findById(payment.order);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Associated order not found.",
            });
        }

        payment.status = action === "verify" ? "verified" : "rejected";
        payment.verifiedBy = req.user.userId;
        payment.verifiedAt = new Date();
        payment.adminNote = adminNote?.trim() || "";
        await payment.save();

        order.paymentStatus = action === "verify" ? "paid" : "rejected";
        if (action === "verify" && order.orderStatus === "Pending") {
            order.orderStatus = "Confirmed";
        }
        order.statusHistory.push({
            status: order.orderStatus,
            note:
                action === "verify"
                    ? `Payment verified by admin (Txn: ${payment.transactionId})`
                    : `Payment rejected by admin: ${adminNote || "Invalid transaction"}`,
            updatedBy: req.user.userId,
        });
        await order.save();

        res.status(200).json({
            success: true,
            message:
                action === "verify"
                    ? "Payment verified and order marked as paid."
                    : "Payment rejected.",
            payment,
            order,
        });
    } catch (error) {
        console.error("Verify Payment Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while verifying payment.",
        });
    }
};

module.exports = {
    getPaymentConfig,
    submitPayment,
    getOrderPayments,
    getAllPayments,
    verifyPayment,
};
