const mongoose = require("mongoose");

const inventoryLogSchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },
        changeType: {
            type: String,
            enum: ["restock", "adjustment", "order_deduction", "order_restoration"],
            required: true,
        },
        quantityChange: {
            type: Number,
            required: true,
        },
        previousStock: {
            type: Number,
            required: true,
        },
        newStock: {
            type: Number,
            required: true,
        },
        referenceOrder: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
        },
        note: {
            type: String,
            trim: true,
        },
        performedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("InventoryLog", inventoryLogSchema);
