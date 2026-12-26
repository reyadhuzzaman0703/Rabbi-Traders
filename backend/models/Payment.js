const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
    {
        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
        },
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        method: {
            type: String,
            enum: ["cash_on_delivery", "bkash", "nagad", "bank_transfer"],
            required: true,
        },
        amount: {
            type: Number,
            required: true,
            min: 0,
        },
        senderNumber: {
            type: String,
            trim: true,
        },
        transactionId: {
            type: String,
            trim: true,
            sparse: true,
        },
        reference: {
            type: String,
            trim: true,
        },
        screenshotUrl: {
            type: String,
            trim: true,
        },
        status: {
            type: String,
            enum: ["submitted", "verified", "rejected"],
            default: "submitted",
        },
        verifiedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        verifiedAt: {
            type: Date,
        },
        adminNote: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

paymentSchema.index({ order: 1, createdAt: -1 });

module.exports = mongoose.model("Payment", paymentSchema);
