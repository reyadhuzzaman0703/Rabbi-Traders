const express = require("express");
const router = express.Router();

const {
    getAdminDashboard,
    getAdminFinancials,
    createEnquiry,
    getAllEnquiries,
    updateEnquiryStatus,
} = require("../controllers/AdminController");

const authMiddleware = require("../middleware/AuthMiddleware");
const roleMiddleware = require("../middleware/RoleMiddleware");

router.get("/dashboard", authMiddleware, roleMiddleware("admin"), getAdminDashboard);
router.get("/financials", authMiddleware, roleMiddleware("admin"), getAdminFinancials);

// Enquiries
router.post("/enquiries", createEnquiry);
router.get("/enquiries", authMiddleware, roleMiddleware("admin"), getAllEnquiries);
router.patch("/enquiries/:enquiryId", authMiddleware, roleMiddleware("admin"), updateEnquiryStatus);

module.exports = router;
