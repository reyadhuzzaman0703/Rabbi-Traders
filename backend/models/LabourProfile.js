const mongoose = require("mongoose");

const labourProfileSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },
        skills: [
            {
                type: String,
                trim: true,
            },
        ],
        experienceYears: {
            type: Number,
            min: 0,
            default: 0,
        },
        serviceLocations: [
            {
                type: String,
                trim: true,
            },
        ],
        bio: {
            type: String,
            trim: true,
        },
        isAvailable: {
            type: Boolean,
            default: true,
        },
        completedJobsCount: {
            type: Number,
            min: 0,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("LabourProfile", labourProfileSchema);
