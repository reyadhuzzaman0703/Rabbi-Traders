const mongoose = require("mongoose");
const ServiceRequest = require("../models/ServiceRequest");
const LabourProfile = require("../models/LabourProfile");
const User = require("../models/User");
const { normalizeBangladeshiPhone, isValidBangladeshiPhone } = require("../utils/phone");

const generateRequestNumber = () => {
    const now = new Date();
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, "");
    const randPart = Math.floor(1000 + Math.random() * 9000);
    return `SRV-${datePart}-${randPart}`;
};

const createServiceRequest = async (req, res) => {
    try {
        const { serviceType, address, description, preferredDate, photos } = req.body;

        if (!serviceType || !description || !description.trim()) {
            return res.status(400).json({
                success: false,
                message: "Service type and description are required.",
            });
        }

        if (!address || !address.fullName || !address.phone || !address.addressLine || !address.city) {
            return res.status(400).json({
                success: false,
                message: "Complete service address is required.",
            });
        }

        const normalizedPhone = normalizeBangladeshiPhone(address.phone);
        if (!isValidBangladeshiPhone(normalizedPhone)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid Bangladeshi mobile number.",
            });
        }

        const request = await ServiceRequest.create({
            requestNumber: generateRequestNumber(),
            customer: req.user.userId,
            serviceType,
            address: {
                fullName: address.fullName.trim(),
                phone: normalizedPhone,
                addressLine: address.addressLine.trim(),
                city: address.city.trim(),
            },
            description: description.trim(),
            photos: Array.isArray(photos) ? photos : [],
            preferredDate: preferredDate ? new Date(preferredDate) : undefined,
            status: "Pending",
            progressNotes: [
                {
                    status: "Pending",
                    note: "Service request submitted by customer",
                    updatedBy: req.user.userId,
                },
            ],
        });

        res.status(201).json({
            success: true,
            message: "Installation service request submitted successfully.",
            serviceRequest: request,
        });
    } catch (error) {
        console.error("Create Service Request Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while submitting service request.",
        });
    }
};

const getMyServiceRequests = async (req, res) => {
    try {
        const requests = await ServiceRequest.find({ customer: req.user.userId })
            .populate("assignedLabour", "name phone")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            requests,
        });
    } catch (error) {
        console.error("Get My Service Requests Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching service requests.",
        });
    }
};

// Admin: list all service requests
const getAllServiceRequests = async (req, res) => {
    try {
        const { status } = req.query;
        const filter = status ? { status } : {};

        const requests = await ServiceRequest.find(filter)
            .populate("customer", "name phone")
            .populate("assignedLabour", "name phone")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            requests,
        });
    } catch (error) {
        console.error("Get All Service Requests Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching service requests.",
        });
    }
};

// Admin: list all labour accounts + profiles
const getAllLabours = async (req, res) => {
    try {
        const labourUsers = await User.find({ role: "labour", isActive: true })
            .select("-password")
            .lean();
        const profiles = await LabourProfile.find().lean();
        const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

        const labours = labourUsers.map((u) => ({
            ...u,
            profile: profileMap.get(u._id.toString()) || null,
        }));

        res.status(200).json({
            success: true,
            labours,
        });
    } catch (error) {
        console.error("Get All Labours Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching labours.",
        });
    }
};

// Admin: assign labour to a service request
const assignLabourToRequest = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { labourId, scheduledDate, note } = req.body;

        if (!mongoose.Types.ObjectId.isValid(requestId) || !mongoose.Types.ObjectId.isValid(labourId)) {
            return res.status(400).json({
                success: false,
                message: "Valid request ID and labour ID are required.",
            });
        }

        const labourUser = await User.findOne({ _id: labourId, role: "labour", isActive: true });
        if (!labourUser) {
            return res.status(404).json({
                success: false,
                message: "Active labour/installer account not found.",
            });
        }

        const request = await ServiceRequest.findById(requestId);
        if (!request) {
            return res.status(404).json({
                success: false,
                message: "Service request not found.",
            });
        }

        request.assignedLabour = labourId;
        request.scheduledDate = scheduledDate ? new Date(scheduledDate) : request.scheduledDate;
        request.status = "Assigned";
        request.progressNotes.push({
            status: "Assigned",
            note: note?.trim() || `Assigned to ${labourUser.name}`,
            updatedBy: req.user.userId,
        });
        await request.save();

        res.status(200).json({
            success: true,
            message: "Labour assigned successfully.",
            serviceRequest: request,
        });
    } catch (error) {
        console.error("Assign Labour Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while assigning labour.",
        });
    }
};

// Labour: get & update own profile
const getMyLabourProfile = async (req, res) => {
    try {
        let profile = await LabourProfile.findOne({ user: req.user.userId }).lean();
        if (!profile) {
            profile = await LabourProfile.create({ user: req.user.userId });
        }
        res.status(200).json({
            success: true,
            profile,
        });
    } catch (error) {
        console.error("Get Labour Profile Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching labour profile.",
        });
    }
};

const updateMyLabourProfile = async (req, res) => {
    try {
        const { skills, experienceYears, serviceLocations, bio, isAvailable } = req.body;
        const updateData = {};

        if (Array.isArray(skills)) updateData.skills = skills;
        if (experienceYears !== undefined) updateData.experienceYears = Math.max(0, Number(experienceYears) || 0);
        if (Array.isArray(serviceLocations)) updateData.serviceLocations = serviceLocations;
        if (bio !== undefined) updateData.bio = bio;
        if (typeof isAvailable === "boolean") updateData.isAvailable = isAvailable;

        const profile = await LabourProfile.findOneAndUpdate(
            { user: req.user.userId },
            updateData,
            { new: true, upsert: true }
        );

        res.status(200).json({
            success: true,
            message: "Labour profile updated.",
            profile,
        });
    } catch (error) {
        console.error("Update Labour Profile Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating labour profile.",
        });
    }
};

// Labour: view assigned jobs
const getMyAssignedJobs = async (req, res) => {
    try {
        const jobs = await ServiceRequest.find({ assignedLabour: req.user.userId })
            .populate("customer", "name phone")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            jobs,
        });
    } catch (error) {
        console.error("Get Assigned Jobs Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching assigned jobs.",
        });
    }
};

// Labour: accept or reject assigned job
const respondToJob = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { action, note } = req.body;

        if (!["accept", "reject"].includes(action)) {
            return res.status(400).json({
                success: false,
                message: "Action must be 'accept' or 'reject'.",
            });
        }

        const job = await ServiceRequest.findOne({
            _id: requestId,
            assignedLabour: req.user.userId,
        });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Assigned job not found.",
            });
        }

        job.status = action === "accept" ? "Accepted" : "Rejected";
        if (action === "reject") {
            job.assignedLabour = null;
        }
        job.progressNotes.push({
            status: job.status,
            note: note?.trim() || (action === "accept" ? "Job accepted by installer" : "Job rejected by installer"),
            updatedBy: req.user.userId,
        });
        await job.save();

        res.status(200).json({
            success: true,
            message: `Job ${action}ed successfully.`,
            job,
        });
    } catch (error) {
        console.error("Respond To Job Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while responding to job.",
        });
    }
};

// Labour: update progress (In Progress / Completed)
const updateJobProgress = async (req, res) => {
    try {
        const { requestId } = req.params;
        const { status, note } = req.body;

        if (!["In Progress", "Completed"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be 'In Progress' or 'Completed'.",
            });
        }

        const job = await ServiceRequest.findOne({
            _id: requestId,
            assignedLabour: req.user.userId,
        });

        if (!job) {
            return res.status(404).json({
                success: false,
                message: "Assigned job not found.",
            });
        }

        const wasCompleted = job.status === "Completed";
        job.status = status;
        job.progressNotes.push({
            status,
            note: note?.trim() || `Status updated to ${status}`,
            updatedBy: req.user.userId,
        });
        await job.save();

        if (status === "Completed" && !wasCompleted) {
            await LabourProfile.findOneAndUpdate(
                { user: req.user.userId },
                { $inc: { completedJobsCount: 1 } },
                { upsert: true }
            );
        }

        res.status(200).json({
            success: true,
            message: `Job marked as ${status}.`,
            job,
        });
    } catch (error) {
        console.error("Update Job Progress Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating job progress.",
        });
    }
};

module.exports = {
    createServiceRequest,
    getMyServiceRequests,
    getAllServiceRequests,
    getAllLabours,
    assignLabourToRequest,
    getMyLabourProfile,
    updateMyLabourProfile,
    getMyAssignedJobs,
    respondToJob,
    updateJobProgress,
};
