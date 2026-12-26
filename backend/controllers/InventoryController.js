const mongoose = require("mongoose");
const Product = require("../models/Product");
const InventoryLog = require("../models/InventoryLog");

const getInventorySummary = async (req, res) => {
    try {
        const products = await Product.find()
            .select("name sku brand unit stock lowStockThreshold isActive discountPrice")
            .sort({ stock: 1 })
            .lean();

        const lowStockProducts = products.filter(
            (p) => p.stock > 0 && p.stock <= (p.lowStockThreshold ?? 5)
        );
        const outOfStockProducts = products.filter((p) => p.stock === 0);

        res.status(200).json({
            success: true,
            summary: {
                totalProducts: products.length,
                inStockCount: products.filter((p) => p.stock > 0).length,
                lowStockCount: lowStockProducts.length,
                outOfStockCount: outOfStockProducts.length,
            },
            lowStockProducts,
            outOfStockProducts,
            products,
        });
    } catch (error) {
        console.error("Inventory Summary Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching inventory summary.",
        });
    }
};

const updateProductStock = async (req, res) => {
    try {
        const { productId } = req.params;
        const { mode = "add", quantity, note } = req.body;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID.",
            });
        }

        const parsedQty = Number(quantity);
        if (Number.isNaN(parsedQty) || (mode === "add" && parsedQty === 0) || (mode === "set" && parsedQty < 0)) {
            return res.status(400).json({
                success: false,
                message: "Valid stock quantity is required.",
            });
        }

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "No such product exists in inventory. Please create it as a new product first.",
            });
        }

        const previousStock = product.stock;
        let newStock;
        let quantityChange;
        let changeType;

        if (mode === "set") {
            newStock = parsedQty;
            quantityChange = newStock - previousStock;
            changeType = "adjustment";
        } else {
            newStock = previousStock + parsedQty;
            if (newStock < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Stock cannot become negative.",
                });
            }
            quantityChange = parsedQty;
            changeType = parsedQty > 0 ? "restock" : "adjustment";
        }

        product.stock = newStock;
        await product.save();

        const log = await InventoryLog.create({
            product: product._id,
            changeType,
            quantityChange,
            previousStock,
            newStock,
            note: note?.trim() || `Stock ${mode === "set" ? "set" : "adjusted"} by admin`,
            performedBy: req.user.userId,
        });

        res.status(200).json({
            success: true,
            message: "Stock updated successfully.",
            product,
            log,
        });
    } catch (error) {
        console.error("Update Stock Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating stock.",
        });
    }
};

const getInventoryLogs = async (req, res) => {
    try {
        const { productId, changeType, page = 1, limit = 30 } = req.query;
        const filter = {};

        if (productId && mongoose.Types.ObjectId.isValid(productId)) {
            filter.product = productId;
        }
        if (changeType) {
            filter.changeType = changeType;
        }

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 30));
        const skip = (pageNum - 1) * limitNum;

        const [logs, total] = await Promise.all([
            InventoryLog.find(filter)
                .populate("product", "name sku")
                .populate("performedBy", "name role")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            InventoryLog.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: logs.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            logs,
        });
    } catch (error) {
        console.error("Get Inventory Logs Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching inventory logs.",
        });
    }
};

module.exports = {
    getInventorySummary,
    updateProductStock,
    getInventoryLogs,
};
