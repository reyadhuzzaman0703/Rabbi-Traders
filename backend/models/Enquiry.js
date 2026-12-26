const mongoose = require("mongoose");

const enquirySchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        phone: { type: String, required: true, trim: true },
        email: { type: String, trim: true, lowercase: true },
        subject: { type: String, trim: true },
        message: { type: String, required: true, trim: true },
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
        },
        status: {
            type: String,
            enum: ["new", "contacted", "resolved"],
            default: "new",
        },
        adminNote: { type: String, trim: true },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Enquiry", enquirySchema);
