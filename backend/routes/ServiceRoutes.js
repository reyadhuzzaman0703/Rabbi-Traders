const express = require("express");
const router = express.Router();

const {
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
} = require("../controllers/ServiceController");

const authMiddleware = require("../middleware/AuthMiddleware");
const roleMiddleware = require("../middleware/RoleMiddleware");

// Customer routes
router.post("/requests", authMiddleware, createServiceRequest);
router.get("/my-requests", authMiddleware, getMyServiceRequests);

// Labour routes
router.get("/labour/profile", authMiddleware, roleMiddleware("labour"), getMyLabourProfile);
router.put("/labour/profile", authMiddleware, roleMiddleware("labour"), updateMyLabourProfile);
router.get("/labour/jobs", authMiddleware, roleMiddleware("labour"), getMyAssignedJobs);
router.patch("/labour/jobs/:requestId/respond", authMiddleware, roleMiddleware("labour"), respondToJob);
router.patch("/labour/jobs/:requestId/progress", authMiddleware, roleMiddleware("labour"), updateJobProgress);

// Admin routes
router.get("/requests", authMiddleware, roleMiddleware("admin"), getAllServiceRequests);
router.get("/labours", authMiddleware, roleMiddleware("admin"), getAllLabours);
router.patch("/requests/:requestId/assign", authMiddleware, roleMiddleware("admin"), assignLabourToRequest);

module.exports = router;
