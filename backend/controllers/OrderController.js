const mongoose = require("mongoose");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const InventoryLog = require("../models/InventoryLog");
const { normalizeBangladeshiPhone, isValidBangladeshiPhone } = require("../utils/phone");

const VALID_PAYMENT_METHODS = ["cash_on_delivery", "bkash", "nagad", "bank_transfer"];
const VALID_ORDER_STATUSES = [
    "Pending",
    "Confirmed",
    "Processing",
    "Ready for Delivery",
    "Shipped",
    "Delivered",
    "Cancelled",
];

const generateOrderNumber = () => {
    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
    const randPart = Math.floor(1000 + Math.random() * 9000);
    return `RT-${datePart}-${randPart}`;
};

const calculateDeliveryCharge = (city, subtotal) => {
    if (subtotal >= 50000) return 0;
    const normalizedCity = (city || "").toLowerCase().trim();
    if (normalizedCity === "dhaka" || normalizedCity === "jessore" || normalizedCity === "jashore") {
        return 150;
    }
    return 350;
};

const restoreOrderStockOnce = async (order, performedBy, note) => {
    if (!order.stockDeducted || order.stockRestored) {
        return;
    }

    for (const item of order.items) {
        const updatedProduct = await Product.findByIdAndUpdate(
            item.product,
            { $inc: { stock: item.quantity, soldCount: -item.quantity } },
            { new: true }
        );
        if (updatedProduct) {
            if (updatedProduct.soldCount < 0) {
                updatedProduct.soldCount = 0;
                await updatedProduct.save();
            }
            await InventoryLog.create({
                product: updatedProduct._id,
                changeType: "order_restoration",
                quantityChange: item.quantity,
                previousStock: updatedProduct.stock - item.quantity,
                newStock: updatedProduct.stock,
                referenceOrder: order._id,
                note: note || `Stock restored from order ${order.orderNumber}`,
                performedBy,
            });
        }
    }

    order.stockRestored = true;
};

const createOrder = async (req, res) => {
    const deductedItems = [];

    try {
        const { deliveryAddress, paymentMethod, idempotencyKey } = req.body;

        if (idempotencyKey) {
            const existingOrder = await Order.findOne({
                customer: req.user.userId,
                idempotencyKey: String(idempotencyKey),
            });
            if (existingOrder) {
                return res.status(200).json({
                    success: true,
                    message: "Order already submitted.",
                    order: existingOrder,
                });
            }
        }

        if (!deliveryAddress || !deliveryAddress.fullName || !deliveryAddress.phone || !deliveryAddress.addressLine || !deliveryAddress.city) {
            return res.status(400).json({
                success: false,
                message: "Full name, phone, address line, and city are required.",
            });
        }

        const normalizedPhone = normalizeBangladeshiPhone(deliveryAddress.phone);
        if (!isValidBangladeshiPhone(normalizedPhone)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid Bangladeshi mobile number for delivery.",
            });
        }

        if (!paymentMethod || !VALID_PAYMENT_METHODS.includes(paymentMethod)) {
            return res.status(400).json({
                success: false,
                message: "Valid payment method is required.",
            });
        }

        const cart = await Cart.findOne({ user: req.user.userId });
        if (!cart || !cart.items || cart.items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Your cart is empty.",
            });
        }

        const orderItems = [];
        let subtotal = 0;
        let originalTotal = 0;

        for (const cartItem of cart.items) {
            const product = await Product.findOneAndUpdate(
                {
                    _id: cartItem.product,
                    isActive: true,
                    stock: { $gte: cartItem.quantity },
                },
                {
                    $inc: { stock: -cartItem.quantity, soldCount: cartItem.quantity },
                },
                { new: true }
            );

            if (!product) {
                // Rollback any previously deducted items in this request
                for (const deducted of deductedItems) {
                    await Product.findByIdAndUpdate(deducted.productId, {
                        $inc: { stock: deducted.quantity, soldCount: -deducted.quantity },
                    });
                }
                return res.status(400).json({
                    success: false,
                    message: "One or more items in your cart are unavailable or have insufficient stock.",
                });
            }

            deductedItems.push({
                productId: product._id,
                quantity: cartItem.quantity,
                newStock: product.stock,
            });

            const unitPrice = product.discountPrice ?? product.originalPrice;
            const lineTotal = unitPrice * cartItem.quantity;
            subtotal += lineTotal;
            originalTotal += product.originalPrice * cartItem.quantity;

            orderItems.push({
                product: product._id,
                name: product.name,
                sku: product.sku,
                unit: product.unit || "Piece",
                image: product.images?.[0] || "",
                quantity: cartItem.quantity,
                originalPrice: product.originalPrice,
                unitPrice,
                lineTotal,
            });
        }

        const discount = Math.max(0, originalTotal - subtotal);
        const deliveryCharge = calculateDeliveryCharge(deliveryAddress.city, subtotal);
        const total = subtotal + deliveryCharge;

        const order = await Order.create({
            orderNumber: generateOrderNumber(),
            customer: req.user.userId,
            idempotencyKey: idempotencyKey ? `${req.user.userId}:${idempotencyKey}` : undefined,
            items: orderItems,
            subtotal,
            discount,
            deliveryCharge,
            total,
            deliveryAddress: {
                fullName: deliveryAddress.fullName.trim(),
                phone: normalizedPhone,
                addressLine: deliveryAddress.addressLine.trim(),
                area: deliveryAddress.area?.trim() || "",
                city: deliveryAddress.city.trim(),
                district: deliveryAddress.district?.trim() || "",
                notes: deliveryAddress.notes?.trim() || "",
            },
            paymentMethod,
            paymentStatus: "pending",
            orderStatus: "Pending",
            stockDeducted: true,
            stockRestored: false,
            statusHistory: [
                {
                    status: "Pending",
                    note: "Order placed by customer",
                    updatedBy: req.user.userId,
                },
            ],
        });

        // Log inventory deductions
        await InventoryLog.insertMany(
            deductedItems.map((d) => ({
                product: d.productId,
                changeType: "order_deduction",
                quantityChange: -d.quantity,
                previousStock: d.newStock + d.quantity,
                newStock: d.newStock,
                referenceOrder: order._id,
                note: `Deducted for order ${order.orderNumber}`,
                performedBy: req.user.userId,
            }))
        );

        // Clear cart
        cart.items = [];
        await cart.save();

        res.status(201).json({
            success: true,
            message: "Order placed successfully.",
            order,
        });
    } catch (error) {
        // Rollback stock if order creation failed after deduction
        for (const deducted of deductedItems) {
            await Product.findByIdAndUpdate(deducted.productId, {
                $inc: { stock: deducted.quantity, soldCount: -deducted.quantity },
            });
        }
        console.error("Create Order Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while creating order.",
        });
    }
};

const getMyOrders = async (req, res) => {
    try {
        const { page = 1, limit = 15 } = req.query;
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
        const skip = (pageNum - 1) * limitNum;

        const [orders, total] = await Promise.all([
            Order.find({ customer: req.user.userId })
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Order.countDocuments({ customer: req.user.userId }),
        ]);

        res.status(200).json({
            success: true,
            count: orders.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            orders,
        });
    } catch (error) {
        console.error("Get My Orders Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching your orders.",
        });
    }
};

const getOrderById = async (req, res) => {
    try {
        const { orderId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID.",
            });
        }

        const order = await Order.findById(orderId)
            .populate("customer", "name phone email")
            .lean();

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found.",
            });
        }

        const isOwner = order.customer._id.toString() === req.user.userId;
        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to view this order.",
            });
        }

        res.status(200).json({
            success: true,
            order,
        });
    } catch (error) {
        console.error("Get Order By ID Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching order.",
        });
    }
};

const getOrderInvoice = async (req, res) => {
    try {
        const { orderId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID.",
            });
        }

        const order = await Order.findById(orderId)
            .populate("customer", "name phone email")
            .lean();

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found.",
            });
        }

        const isOwner = order.customer._id.toString() === req.user.userId;
        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this invoice.",
            });
        }

        res.status(200).json({
            success: true,
            invoice: {
                invoiceNumber: `INV-${order.orderNumber}`,
                issuedAt: order.createdAt,
                company: {
                    name: "Rabbi Traders",
                    tagline: "Premium Tiles, Sanitaryware & Bathroom Fittings",
                    country: "Bangladesh",
                },
                customer: order.customer,
                deliveryAddress: order.deliveryAddress,
                items: order.items,
                subtotal: order.subtotal,
                discount: order.discount,
                deliveryCharge: order.deliveryCharge,
                total: order.total,
                paymentMethod: order.paymentMethod,
                paymentStatus: order.paymentStatus,
                orderStatus: order.orderStatus,
            },
        });
    } catch (error) {
        console.error("Get Order Invoice Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while generating invoice.",
        });
    }
};

const cancelMyOrder = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { reason } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID.",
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
                message: "You can only cancel your own orders.",
            });
        }

        if (order.orderStatus !== "Pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending orders can be cancelled by customer.",
            });
        }

        order.orderStatus = "Cancelled";
        order.statusHistory.push({
            status: "Cancelled",
            note: reason?.trim() || "Cancelled by customer",
            updatedBy: req.user.userId,
        });

        await restoreOrderStockOnce(order, req.user.userId, "Cancelled by customer");
        await order.save();

        res.status(200).json({
            success: true,
            message: "Order cancelled successfully.",
            order,
        });
    } catch (error) {
        console.error("Cancel Order Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while cancelling order.",
        });
    }
};

const getAllOrders = async (req, res) => {
    try {
        const { orderStatus, paymentStatus, paymentMethod, q, page = 1, limit = 20 } = req.query;
        const filter = {};

        if (orderStatus && VALID_ORDER_STATUSES.includes(orderStatus)) {
            filter.orderStatus = orderStatus;
        }
        if (paymentStatus) {
            filter.paymentStatus = paymentStatus;
        }
        if (paymentMethod && VALID_PAYMENT_METHODS.includes(paymentMethod)) {
            filter.paymentMethod = paymentMethod;
        }
        if (q && q.trim()) {
            const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.$or = [
                { orderNumber: { $regex: escaped, $options: "i" } },
                { "deliveryAddress.fullName": { $regex: escaped, $options: "i" } },
                { "deliveryAddress.phone": { $regex: escaped, $options: "i" } },
            ];
        }

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [orders, total] = await Promise.all([
            Order.find(filter)
                .populate("customer", "name phone email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Order.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: orders.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            orders,
        });
    } catch (error) {
        console.error("Get All Orders Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching orders.",
        });
    }
};

const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { orderStatus, note } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID.",
            });
        }

        if (!orderStatus || !VALID_ORDER_STATUSES.includes(orderStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status.",
            });
        }

        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found.",
            });
        }

        if (order.orderStatus === "Cancelled" && orderStatus !== "Cancelled") {
            return res.status(400).json({
                success: false,
                message: "Cancelled orders cannot be reopened.",
            });
        }

        order.orderStatus = orderStatus;
        order.statusHistory.push({
            status: orderStatus,
            note: note?.trim() || `Order status updated to ${orderStatus}`,
            updatedBy: req.user.userId,
        });

        if (orderStatus === "Cancelled") {
            await restoreOrderStockOnce(order, req.user.userId, note || "Cancelled by admin");
        }

        if (orderStatus === "Delivered" && order.paymentMethod === "cash_on_delivery" && order.paymentStatus === "pending") {
            order.paymentStatus = "paid";
        }

        await order.save();

        res.status(200).json({
            success: true,
            message: `Order status updated to ${orderStatus}.`,
            order,
        });
    } catch (error) {
        console.error("Update Order Status Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating order status.",
        });
    }
};

module.exports = {
    createOrder,
    getMyOrders,
    getOrderById,
    getOrderInvoice,
    cancelMyOrder,
    getAllOrders,
    updateOrderStatus,
};
