const Order = require("../models/Order");
const User = require("../models/User");
const Product = require("../models/Product");
const Payment = require("../models/Payment");
const ServiceRequest = require("../models/ServiceRequest");
const Enquiry = require("../models/Enquiry");

const getAdminDashboard = async (req, res) => {
    try {
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
        sixMonthsAgo.setDate(1);
        sixMonthsAgo.setHours(0, 0, 0, 0);

        const [
            totalOrders,
            pendingOrders,
            totalCustomers,
            totalLabours,
            totalProducts,
            allProducts,
            pendingPayments,
            pendingServiceRequests,
            newEnquiries,
            revenueAgg,
            monthlyAgg,
            statusAgg,
            paymentMethodAgg,
            brandSalesAgg,
            topProducts,
            recentOrders,
        ] = await Promise.all([
            Order.countDocuments(),
            Order.countDocuments({ orderStatus: "Pending" }),
            User.countDocuments({ role: "customer" }),
            User.countDocuments({ role: "labour" }),
            Product.countDocuments(),
            Product.find().select("stock lowStockThreshold").lean(),
            Payment.countDocuments({ status: "submitted" }),
            ServiceRequest.countDocuments({ status: "Pending" }),
            Enquiry.countDocuments({ status: "new" }),
            Order.aggregate([
                { $match: { orderStatus: { $ne: "Cancelled" } } },
                {
                    $group: {
                        _id: null,
                        totalRevenue: { $sum: "$total" },
                        paidRevenue: {
                            $sum: {
                                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$total", 0],
                            },
                        },
                    },
                },
            ]),
            Order.aggregate([
                {
                    $match: {
                        createdAt: { $gte: sixMonthsAgo },
                        orderStatus: { $ne: "Cancelled" },
                    },
                },
                {
                    $group: {
                        _id: {
                            year: { $year: "$createdAt" },
                            month: { $month: "$createdAt" },
                        },
                        revenue: { $sum: "$total" },
                        orders: { $sum: 1 },
                    },
                },
                { $sort: { "_id.year": 1, "_id.month": 1 } },
            ]),
            Order.aggregate([
                {
                    $group: {
                        _id: "$orderStatus",
                        count: { $sum: 1 },
                    },
                },
            ]),
            Order.aggregate([
                { $match: { orderStatus: { $ne: "Cancelled" } } },
                {
                    $group: {
                        _id: "$paymentMethod",
                        count: { $sum: 1 },
                        amount: { $sum: "$total" },
                    },
                },
            ]),
            Product.aggregate([
                { $match: { brand: { $nin: [null, ""] } } },
                { $sort: { soldCount: -1 } },
                {
                    $group: {
                        _id: "$brand",
                        totalSold: { $sum: "$soldCount" },
                        productCount: { $sum: 1 },
                        estimatedSalesValue: {
                            $sum: { $multiply: ["$soldCount", "$discountPrice"] },
                        },
                        items: {
                            $push: {
                                _id: "$_id",
                                name: "$name",
                                sku: "$sku",
                                unit: "$unit",
                                stock: "$stock",
                                lowStockThreshold: "$lowStockThreshold",
                                soldCount: "$soldCount",
                                discountPrice: "$discountPrice",
                                originalPrice: "$originalPrice",
                                isActive: "$isActive",
                            },
                        },
                    },
                },
                { $sort: { totalSold: -1, estimatedSalesValue: -1 } },
                { $limit: 8 },
            ]),
            Product.find({ isActive: true })
                .select("name brand soldCount stock discountPrice unit")
                .sort({ soldCount: -1 })
                .limit(5)
                .lean(),
            Order.find()
                .populate("customer", "name phone")
                .sort({ createdAt: -1 })
                .limit(8)
                .lean(),
        ]);

        // Build continuous 6-month series
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthlyMap = new Map(
            monthlyAgg.map((m) => [`${m._id.year}-${m._id.month}`, m])
        );
        const monthlyRevenue = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const y = d.getFullYear();
            const m = d.getMonth() + 1;
            const found = monthlyMap.get(`${y}-${m}`);
            monthlyRevenue.push({
                label: monthNames[m - 1],
                revenue: found?.revenue || 0,
                orders: found?.orders || 0,
            });
        }

        const lowStockCount = allProducts.filter(
            (p) => p.stock > 0 && p.stock <= (p.lowStockThreshold ?? 5)
        ).length;
        const outOfStockCount = allProducts.filter((p) => p.stock === 0).length;

        res.status(200).json({
            success: true,
            stats: {
                totalRevenue: revenueAgg[0]?.totalRevenue || 0,
                paidRevenue: revenueAgg[0]?.paidRevenue || 0,
                totalOrders,
                pendingOrders,
                totalCustomers,
                totalLabours,
                totalProducts,
                lowStockCount,
                outOfStockCount,
                pendingPayments,
                pendingServiceRequests,
                newEnquiries,
            },
            charts: {
                monthlyRevenue,
                ordersByStatus: statusAgg.map((s) => ({ status: s._id, count: s.count })),
                paymentMethods: paymentMethodAgg.map((p) => ({
                    method: p._id,
                    count: p.count,
                    amount: p.amount,
                })),
                brandSales: brandSalesAgg.map((b) => ({
                    brand: b._id,
                    totalSold: b.totalSold,
                    productCount: b.productCount,
                    estimatedSalesValue: b.estimatedSalesValue,
                    items: b.items || [],
                })),
            },
            topProducts,
            recentOrders,
        });
    } catch (error) {
        console.error("Admin Dashboard Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while loading dashboard statistics.",
        });
    }
};

const createEnquiry = async (req, res) => {
    try {
        const { name, phone, email, subject, message, productId } = req.body;
        if (!name || !name.trim() || !phone || !phone.trim() || !message || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Name, phone, and message are required.",
            });
        }

        const enquiry = await Enquiry.create({
            name: name.trim(),
            phone: phone.trim(),
            email: email?.trim(),
            subject: subject?.trim(),
            message: message.trim(),
            product: productId || undefined,
        });

        res.status(201).json({
            success: true,
            message: "Thank you! Your enquiry has been submitted.",
            enquiry,
        });
    } catch (error) {
        console.error("Create Enquiry Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while submitting enquiry.",
        });
    }
};

const getAllEnquiries = async (req, res) => {
    try {
        const enquiries = await Enquiry.find()
            .populate("product", "name slug")
            .sort({ createdAt: -1 })
            .lean();

        res.status(200).json({
            success: true,
            enquiries,
        });
    } catch (error) {
        console.error("Get Enquiries Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching enquiries.",
        });
    }
};

const updateEnquiryStatus = async (req, res) => {
    try {
        const { enquiryId } = req.params;
        const { status, adminNote } = req.body;
        if (!["new", "contacted", "resolved"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid enquiry status.",
            });
        }

        const enquiry = await Enquiry.findByIdAndUpdate(
            enquiryId,
            { status, ...(adminNote !== undefined ? { adminNote } : {}) },
            { new: true }
        );
        if (!enquiry) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Enquiry updated.",
            enquiry,
        });
    } catch (error) {
        console.error("Update Enquiry Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating enquiry.",
        });
    }
};

const getAdminFinancials = async (req, res) => {
    try {
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
        sixMonthsAgo.setDate(1);
        sixMonthsAgo.setHours(0, 0, 0, 0);

        const [products, ordersAgg, monthlyOrderAgg] = await Promise.all([
            Product.find()
                .select("name sku brand unit stock soldCount costPrice originalPrice discountPrice isActive")
                .sort({ soldCount: -1 })
                .lean(),
            Order.aggregate([
                { $match: { orderStatus: { $ne: "Cancelled" } } },
                {
                    $group: {
                        _id: null,
                        totalOrderRevenue: { $sum: "$total" },
                        paidOrderRevenue: {
                            $sum: {
                                $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$total", 0],
                            },
                        },
                        orderCount: { $sum: 1 },
                    },
                },
            ]),
            Order.aggregate([
                {
                    $match: {
                        createdAt: { $gte: sixMonthsAgo },
                        orderStatus: { $ne: "Cancelled" },
                    },
                },
                {
                    $group: {
                        _id: {
                            year: { $year: "$createdAt" },
                            month: { $month: "$createdAt" },
                        },
                        revenue: { $sum: "$total" },
                        orders: { $sum: 1 },
                    },
                },
                { $sort: { "_id.year": 1, "_id.month": 1 } },
            ]),
        ]);

        let currentStockCostValue = 0;
        let totalPurchasedAllTimeValue = 0;
        let currentStockRetailValue = 0;
        let totalProductSalesRevenue = 0;
        let totalCostOfGoodsSold = 0;

        const productBreakdown = products.map((p) => {
            const costPerUnit = p.costPrice || 0;
            const sellPerUnit = p.discountPrice ?? p.originalPrice ?? 0;
            const stockQty = p.stock || 0;
            const soldQty = p.soldCount || 0;

            const stockCost = stockQty * costPerUnit;
            const totalBoughtCost = (stockQty + soldQty) * costPerUnit;
            const soldRevenue = soldQty * sellPerUnit;
            const soldCost = soldQty * costPerUnit;
            const profit = soldRevenue - soldCost;

            currentStockCostValue += stockCost;
            totalPurchasedAllTimeValue += totalBoughtCost;
            currentStockRetailValue += stockQty * sellPerUnit;
            totalProductSalesRevenue += soldRevenue;
            totalCostOfGoodsSold += soldCost;

            return {
                _id: p._id,
                name: p.name,
                sku: p.sku,
                brand: p.brand,
                unit: p.unit || "Piece",
                stock: stockQty,
                soldCount: soldQty,
                costPrice: costPerUnit,
                sellingPrice: sellPerUnit,
                stockCost,
                totalBoughtCost,
                soldRevenue,
                soldCost,
                profit,
                isActive: p.isActive,
            };
        });

        productBreakdown.sort((a, b) => b.profit - a.profit);

        const totalGrossProfit = totalProductSalesRevenue - totalCostOfGoodsSold;
        const profitMarginPct =
            totalProductSalesRevenue > 0
                ? Number(((totalGrossProfit / totalProductSalesRevenue) * 100).toFixed(1))
                : 0;

        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthlyMap = new Map(
            monthlyOrderAgg.map((m) => [`${m._id.year}-${m._id.month}`, m])
        );
        const monthlyChart = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const y = d.getFullYear();
            const m = d.getMonth() + 1;
            const found = monthlyMap.get(`${y}-${m}`);
            const rev = found?.revenue || 0;
            monthlyChart.push({
                label: monthNames[m - 1],
                revenue: rev,
                orders: found?.orders || 0,
                estimatedProfit: Math.round((rev * profitMarginPct) / 100),
            });
        }

        res.status(200).json({
            success: true,
            summary: {
                currentStockCostValue,
                totalPurchasedAllTimeValue,
                currentStockRetailValue,
                totalProductSalesRevenue,
                totalCostOfGoodsSold,
                totalGrossProfit,
                profitMarginPct,
                totalOrderRevenue: ordersAgg[0]?.totalOrderRevenue || 0,
                paidOrderRevenue: ordersAgg[0]?.paidOrderRevenue || 0,
                orderCount: ordersAgg[0]?.orderCount || 0,
            },
            monthlyChart,
            productBreakdown,
        });
    } catch (error) {
        console.error("Admin Financials Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while loading financial analytics.",
        });
    }
};

module.exports = {
    getAdminDashboard,
    getAdminFinancials,
    createEnquiry,
    getAllEnquiries,
    updateEnquiryStatus,
};
