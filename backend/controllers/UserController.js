const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const getMyProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        res.status(200).json({
            success: true,
            user,
        });

    } catch (error) {
        console.error("Get Profile Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while fetching profile.",
        });
    }
};


const updateMyProfile = async (req, res) => {
    try {
        const { name, email } = req.body;

        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        // Update name if provided
        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Name cannot be empty.",
                });
            }

            user.name = name.trim();
        }

        // Update email if provided
        if (email !== undefined) {
            if (email.trim() === "") {
                user.email = undefined;
            } else {
                const existingEmail = await User.findOne({
                    email: email.toLowerCase().trim(),
                    _id: { $ne: user._id },
                });

                if (existingEmail) {
                    return res.status(409).json({
                        success: false,
                        message: "Email is already registered.",
                    });
                }

                user.email = email.toLowerCase().trim();
            }
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
            },
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while updating profile.",
        });
    }
};

const changeMyPassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        // Check required fields
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required.",
            });
        }

        // Check new password length
        if (newPassword.length < 6) {
            return res.status(400).json({
                success: false,
                message: "New password must be at least 6 characters.",
            });
        }

        // Find logged-in user
        const user = await User.findById(req.user.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        // Verify current password
        const isPasswordMatch = await bcrypt.compare(
            currentPassword,
            user.password
        );

        if (!isPasswordMatch) {
            return res.status(401).json({
                success: false,
                message: "Current password is incorrect.",
            });
        }

        // Hash new password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        // Save new password
        user.password = hashedPassword;

        await user.save();

        res.status(200).json({
            success: true,
            message: "Password changed successfully.",
        });

    } catch (error) {
        console.error("Change Password Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while changing password.",
        });
    }
};

const getAllUsers = async (req, res) => {
    try {
        const { role, isActive, q, page = 1, limit = 20 } = req.query;
        const filter = {};

        if (role && ["customer", "admin", "labour"].includes(role)) {
            filter.role = role;
        }

        if (isActive === "true" || isActive === "false") {
            filter.isActive = isActive === "true";
        }

        if (q && q.trim()) {
            const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.$or = [
                { name: { $regex: escaped, $options: "i" } },
                { phone: { $regex: escaped, $options: "i" } },
                { email: { $regex: escaped, $options: "i" } },
            ];
        }

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [users, total] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            User.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: users.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            users,
        });
    } catch (error) {
        console.error("Get All Users Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching users.",
        });
    }
};

const getUserById = async (req, res) => {
    try {
        const { userId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID.",
            });
        }

        const user = await User.findById(userId).select("-password").lean();
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        console.error("Get User By ID Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching user.",
        });
    }
};

const updateUserStatus = async (req, res) => {
    try {
        const { userId } = req.params;
        const { isActive } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID.",
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be a boolean.",
            });
        }

        if (userId === req.user.userId && !isActive) {
            return res.status(400).json({
                success: false,
                message: "You cannot deactivate your own account.",
            });
        }

        const user = await User.findByIdAndUpdate(
            userId,
            { isActive },
            { new: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: isActive
                ? "User account activated."
                : "User account deactivated.",
            user,
        });
    } catch (error) {
        console.error("Update User Status Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating user status.",
        });
    }
};

const updateUserRole = async (req, res) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID.",
            });
        }

        if (!["customer", "admin", "labour"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Invalid role. Must be customer, admin, or labour.",
            });
        }

        if (userId === req.user.userId && role !== "admin") {
            return res.status(400).json({
                success: false,
                message: "You cannot remove your own admin role.",
            });
        }

        const user = await User.findByIdAndUpdate(
            userId,
            { role },
            { new: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "User role updated successfully.",
            user,
        });
    } catch (error) {
        console.error("Update User Role Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating user role.",
        });
    }
};

module.exports = {
    getMyProfile,
    updateMyProfile,  
    changeMyPassword,
    getAllUsers,
    getUserById,
    updateUserStatus,
    updateUserRole,
};