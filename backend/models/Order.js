const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        name: {
            type: String,
            required: true,
        },
        sku: {
            type: String,
        },
        unit: {
            type: String,
            default: "Piece",
        },
        image: {
            type: String,
        },
        quantity: {
            type: Number,
            required: true,
            min: 1,
        },
        originalPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        unitPrice: {
            type: Number,
            required: true,
            min: 0,
        },
        lineTotal: {
            type: Number,
            required: true,
            min: 0,
        },
    },
    { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
    {
        status: {
            type: String,
            required: true,
        },
        note: {
            type: String,
            trim: true,
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        updatedAt: {
            type: Date,
            default: Date.now,
        },
    },
    { _id: false }
);

const orderSchema = new mongoose.Schema(
    {
        orderNumber: {
            type: String,
            required: true,
            unique: true,
        },
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        idempotencyKey: {
            type: String,
            sparse: true,
            unique: true,
        },
        items: {
            type: [orderItemSchema],
            required: true,
            validate: [(v) => v.length > 0, "Order must contain at least one item."],
        },
        subtotal: {
            type: Number,
            required: true,
            min: 0,
        },
        discount: {
            type: Number,
            default: 0,
            min: 0,
        },
        deliveryCharge: {
            type: Number,
            default: 0,
            min: 0,
        },
        total: {
            type: Number,
            required: true,
            min: 0,
        },
        deliveryAddress: {
            fullName: { type: String, required: true, trim: true },
            phone: { type: String, required: true, trim: true },
            addressLine: { type: String, required: true, trim: true },
            area: { type: String, trim: true },
            city: { type: String, required: true, trim: true },
            district: { type: String, trim: true },
            notes: { type: String, trim: true },
        },
        paymentMethod: {
            type: String,
            enum: ["cash_on_delivery", "bkash", "nagad", "bank_transfer"],
            required: true,
        },
        paymentStatus: {
            type: String,
            enum: ["pending", "submitted", "verified", "rejected", "paid"],
            default: "pending",
        },
        orderStatus: {
            type: String,
            enum: [
                "Pending",
                "Confirmed",
                "Processing",
                "Ready for Delivery",
                "Shipped",
                "Delivered",
                "Cancelled",
            ],
            default: "Pending",
        },
        statusHistory: [statusHistorySchema],
        stockDeducted: {
            type: Boolean,
            default: false,
        },
        stockRestored: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

orderSchema.index({ customer: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
