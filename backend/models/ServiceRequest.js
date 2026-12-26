const mongoose = require("mongoose");

const serviceProgressSchema = new mongoose.Schema(
    {
        status: { type: String, required: true },
        note: { type: String, trim: true },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        updatedAt: { type: Date, default: Date.now },
    },
    { _id: false }
);

const serviceRequestSchema = new mongoose.Schema(
    {
        requestNumber: {
            type: String,
            required: true,
            unique: true,
        },
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        serviceType: {
            type: String,
            enum: [
                "Tile Installation",
                "Sanitaryware Fitting",
                "Faucet & Pipe Fitting",
                "Bathroom Renovation",
                "Repair & Maintenance",
            ],
            required: true,
        },
        address: {
            fullName: { type: String, required: true, trim: true },
            phone: { type: String, required: true, trim: true },
            addressLine: { type: String, required: true, trim: true },
            city: { type: String, required: true, trim: true },
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        photos: [{ type: String }],
        preferredDate: {
            type: Date,
        },
        assignedLabour: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        scheduledDate: {
            type: Date,
        },
        status: {
            type: String,
            enum: [
                "Pending",
                "Assigned",
                "Accepted",
                "In Progress",
                "Completed",
                "Rejected",
                "Cancelled",
            ],
            default: "Pending",
        },
        progressNotes: [serviceProgressSchema],
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("ServiceRequest", serviceRequestSchema);
