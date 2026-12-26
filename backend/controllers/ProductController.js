const mongoose = require("mongoose");
const Product = require("../models/Product");
const Category = require("../models/Category");

const generateSlug = (text) => {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
};

const ensureUniqueSlug = async (baseSlug, excludeId = null) => {
    let slug = baseSlug || `product-${Date.now()}`;
    let counter = 1;
    while (true) {
        const query = { slug };
        if (excludeId) query._id = { $ne: excludeId };
        const existing = await Product.findOne(query).select("_id").lean();
        if (!existing) return slug;
        slug = `${baseSlug}-${counter++}`;
    }
};

const createProduct = async (req, res) => {
    try {
        const {
            name,
            slug,
            sku,
            description,
            subcategory,
            brand,
            unit = "Piece",
            costPrice = 0,
            originalPrice,
            discountPercentage = 0,
            discountPrice,
            images,
            specifications,
            dimensions,
            material,
            color,
            warranty,
            tileSpecs,
            isFeatured = false,
            isBestSeller = false,
            stock = 0,
            lowStockThreshold = 5,
        } = req.body;

        if (!name || !name.trim() || !subcategory || originalPrice === undefined) {
            return res.status(400).json({
                success: false,
                message: "Name, subcategory and original price are required.",
            });
        }

        const parsedOriginalPrice = Number(originalPrice);
        if (Number.isNaN(parsedOriginalPrice) || parsedOriginalPrice < 0) {
            return res.status(400).json({
                success: false,
                message: "Original price must be a valid non-negative number.",
            });
        }

        const parsedDiscountPercentage = Number(discountPercentage);
        if (
            Number.isNaN(parsedDiscountPercentage) ||
            parsedDiscountPercentage < 0 ||
            parsedDiscountPercentage > 100
        ) {
            return res.status(400).json({
                success: false,
                message: "Discount percentage must be between 0 and 100.",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(subcategory)) {
            return res.status(400).json({
                success: false,
                message: "Invalid subcategory ID.",
            });
        }

        const subcategoryData = await Category.findById(subcategory);
        if (!subcategoryData) {
            return res.status(404).json({
                success: false,
                message: "Subcategory not found.",
            });
        }

        if (subcategoryData.parent === null) {
            return res.status(400).json({
                success: false,
                message: "Product must belong to a subcategory.",
            });
        }

        const calculatedDiscountPrice =
            parsedOriginalPrice -
            (parsedOriginalPrice * parsedDiscountPercentage) / 100;

        let finalDiscountPrice;
        let isDiscountPriceOverridden = false;

        if (discountPrice !== undefined && discountPrice !== null && discountPrice !== "") {
            finalDiscountPrice = Number(discountPrice);
            if (Number.isNaN(finalDiscountPrice) || finalDiscountPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Discount price must be a valid non-negative number.",
                });
            }
            if (finalDiscountPrice > parsedOriginalPrice) {
                return res.status(400).json({
                    success: false,
                    message: "Discount price cannot be greater than original price.",
                });
            }
            if (Math.abs(finalDiscountPrice - calculatedDiscountPrice) > 0.01) {
                isDiscountPriceOverridden = true;
            }
        } else {
            finalDiscountPrice = calculatedDiscountPrice;
        }

        const parsedStock = Number(stock);
        if (Number.isNaN(parsedStock) || parsedStock < 0) {
            return res.status(400).json({
                success: false,
                message: "Stock must be a valid non-negative number.",
            });
        }

        const baseSlug = generateSlug(slug || name);
        const uniqueSlug = await ensureUniqueSlug(baseSlug);

        if (sku && sku.trim()) {
            const existingSku = await Product.findOne({ sku: sku.trim() }).select("_id").lean();
            if (existingSku) {
                return res.status(409).json({
                    success: false,
                    message: "A product with this SKU already exists.",
                });
            }
        }

        const product = await Product.create({
            name: name.trim(),
            slug: uniqueSlug,
            sku: sku && sku.trim() ? sku.trim() : undefined,
            description,
            subcategory,
            brand: brand ? brand.trim() : undefined,
            unit,
            costPrice: Number(costPrice) >= 0 ? Number(costPrice) : 0,
            originalPrice: parsedOriginalPrice,
            discountPercentage: parsedDiscountPercentage,
            discountPrice: finalDiscountPrice,
            isDiscountPriceOverridden,
            stock: parsedStock,
            lowStockThreshold: Number(lowStockThreshold) >= 0 ? Number(lowStockThreshold) : 5,
            images: Array.isArray(images) ? images : [],
            specifications,
            dimensions,
            material,
            color,
            warranty,
            tileSpecs,
            isFeatured: Boolean(isFeatured),
            isBestSeller: Boolean(isBestSeller),
        });

        res.status(201).json({
            success: true,
            message: "Product created successfully.",
            product,
        });
    } catch (error) {
        console.error("Create Product Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while creating product.",
        });
    }
};

const getAllProducts = async (req, res) => {
    try {
        const {
            category,
            subcategory,
            brand,
            q,
            minPrice,
            maxPrice,
            featured,
            bestSeller,
            inStock,
            includeInactive,
            status,
            sort = "newest",
            page = 1,
            limit = 20,
        } = req.query;

        const isAdmin = req.user && req.user.role === "admin";
        const filter = {};

        if (isAdmin && includeInactive === "true") {
            if (status === "active") filter.isActive = true;
            if (status === "inactive") filter.isActive = false;
        } else {
            filter.isActive = true;
        }

        if (subcategory && mongoose.Types.ObjectId.isValid(subcategory)) {
            filter.subcategory = subcategory;
        } else if (category && mongoose.Types.ObjectId.isValid(category)) {
            const subcategories = await Category.find({
                parent: category,
                ...(filter.isActive !== undefined ? { isActive: filter.isActive } : {}),
            }).select("_id");
            filter.subcategory = { $in: subcategories.map((item) => item._id) };
        }

        if (brand && brand.trim()) {
            const escapedBrand = brand.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.brand = { $regex: `^${escapedBrand}$`, $options: "i" };
        }

        if (featured === "true") {
            filter.isFeatured = true;
        }

        if (bestSeller === "true") {
            filter.isBestSeller = true;
        }

        if (inStock === "true") {
            filter.stock = { $gt: 0 };
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.discountPrice = {};
            if (minPrice !== undefined && minPrice !== "" && !Number.isNaN(Number(minPrice))) {
                filter.discountPrice.$gte = Number(minPrice);
            }
            if (maxPrice !== undefined && maxPrice !== "" && !Number.isNaN(Number(maxPrice))) {
                filter.discountPrice.$lte = Number(maxPrice);
            }
            if (Object.keys(filter.discountPrice).length === 0) {
                delete filter.discountPrice;
            }
        }

        if (q && q.trim()) {
            const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.$or = [
                { name: { $regex: escaped, $options: "i" } },
                { brand: { $regex: escaped, $options: "i" } },
                { sku: { $regex: escaped, $options: "i" } },
                { description: { $regex: escaped, $options: "i" } },
            ];
        }

        let sortOption = { createdAt: -1 };
        if (sort === "price_asc") sortOption = { discountPrice: 1 };
        else if (sort === "price_desc") sortOption = { discountPrice: -1 };
        else if (sort === "bestselling") sortOption = { soldCount: -1, createdAt: -1 };
        else if (sort === "name") sortOption = { name: 1 };

        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
        const skip = (pageNum - 1) * limitNum;

        const [products, total] = await Promise.all([
            Product.find(filter)
                .populate({
                    path: "subcategory",
                    select: "name slug parent",
                    populate: {
                        path: "parent",
                        select: "name slug",
                    },
                })
                .sort(sortOption)
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Product.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            count: products.length,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            products,
        });
    } catch (error) {
        console.error("Get All Products Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching products.",
        });
    }
};

const getProductById = async (req, res) => {
    try {
        const { idOrSlug } = req.params;
        const isAdmin = req.user && req.user.role === "admin";

        const query = mongoose.Types.ObjectId.isValid(idOrSlug)
            ? { _id: idOrSlug }
            : { slug: idOrSlug.toLowerCase() };

        if (!isAdmin) {
            query.isActive = true;
        }

        const product = await Product.findOne(query)
            .populate({
                path: "subcategory",
                select: "name slug parent",
                populate: {
                    path: "parent",
                    select: "name slug",
                },
            })
            .lean();

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        res.status(200).json({
            success: true,
            product,
        });
    } catch (error) {
        console.error("Get Product By ID Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching product.",
        });
    }
};

const getBrands = async (req, res) => {
    try {
        const brands = await Product.distinct("brand", {
            isActive: true,
            brand: { $nin: [null, ""] },
        });
        res.status(200).json({
            success: true,
            brands: brands.sort(),
        });
    } catch (error) {
        console.error("Get Brands Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while fetching brands.",
        });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID.",
            });
        }

        const {
            name,
            slug,
            sku,
            description,
            subcategory,
            brand,
            unit,
            costPrice,
            originalPrice,
            discountPercentage,
            discountPrice,
            stock,
            lowStockThreshold,
            images,
            specifications,
            dimensions,
            material,
            color,
            warranty,
            tileSpecs,
            isFeatured,
            isBestSeller,
            isActive,
        } = req.body;

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Product name cannot be empty.",
                });
            }
            product.name = name.trim();
        }

        if (slug !== undefined && slug.trim()) {
            product.slug = await ensureUniqueSlug(generateSlug(slug), product._id);
        }

        if (sku !== undefined) {
            if (sku && sku.trim()) {
                const existingSku = await Product.findOne({
                    sku: sku.trim(),
                    _id: { $ne: product._id },
                }).select("_id").lean();
                if (existingSku) {
                    return res.status(409).json({
                        success: false,
                        message: "A product with this SKU already exists.",
                    });
                }
                product.sku = sku.trim();
            } else {
                product.sku = undefined;
            }
        }

        if (description !== undefined) product.description = description;
        if (brand !== undefined) product.brand = brand ? brand.trim() : brand;
        if (unit !== undefined) product.unit = unit;
        if (costPrice !== undefined) {
            const parsedCost = Number(costPrice);
            if (Number.isNaN(parsedCost) || parsedCost < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Cost price must be a valid non-negative number.",
                });
            }
            product.costPrice = parsedCost;
        }
        if (images !== undefined) product.images = images;
        if (specifications !== undefined) product.specifications = specifications;
        if (dimensions !== undefined) product.dimensions = dimensions;
        if (material !== undefined) product.material = material;
        if (color !== undefined) product.color = color;
        if (warranty !== undefined) product.warranty = warranty;
        if (tileSpecs !== undefined) product.tileSpecs = tileSpecs;
        if (isFeatured !== undefined) product.isFeatured = Boolean(isFeatured);
        if (isBestSeller !== undefined) product.isBestSeller = Boolean(isBestSeller);
        if (lowStockThreshold !== undefined) product.lowStockThreshold = Number(lowStockThreshold);

        if (subcategory !== undefined) {
            const subcategoryData = await Category.findById(subcategory);
            if (!subcategoryData) {
                return res.status(404).json({
                    success: false,
                    message: "Subcategory not found.",
                });
            }
            if (subcategoryData.parent === null) {
                return res.status(400).json({
                    success: false,
                    message: "Product must belong to a subcategory.",
                });
            }
            product.subcategory = subcategory;
        }

        if (originalPrice !== undefined) {
            const parsedOriginalPrice = Number(originalPrice);
            if (Number.isNaN(parsedOriginalPrice) || parsedOriginalPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Original price must be a valid non-negative number.",
                });
            }
            product.originalPrice = parsedOriginalPrice;
        }

        if (discountPercentage !== undefined) {
            const parsedDiscountPercentage = Number(discountPercentage);
            if (
                Number.isNaN(parsedDiscountPercentage) ||
                parsedDiscountPercentage < 0 ||
                parsedDiscountPercentage > 100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Discount percentage must be between 0 and 100.",
                });
            }
            product.discountPercentage = parsedDiscountPercentage;
        }

        const calculatedDiscountPrice =
            product.originalPrice -
            (product.originalPrice * product.discountPercentage) / 100;

        if (discountPrice !== undefined && discountPrice !== null && discountPrice !== "") {
            const parsedDiscountPrice = Number(discountPrice);
            if (Number.isNaN(parsedDiscountPrice) || parsedDiscountPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Discount price must be a valid non-negative number.",
                });
            }
            if (parsedDiscountPrice > product.originalPrice) {
                return res.status(400).json({
                    success: false,
                    message: "Discount price cannot be greater than original price.",
                });
            }
            product.discountPrice = parsedDiscountPrice;
            product.isDiscountPriceOverridden =
                Math.abs(parsedDiscountPrice - calculatedDiscountPrice) > 0.01;
        } else if (originalPrice !== undefined || discountPercentage !== undefined) {
            product.discountPrice = calculatedDiscountPrice;
            product.isDiscountPriceOverridden = false;
        }

        if (stock !== undefined) {
            const parsedStock = Number(stock);
            if (Number.isNaN(parsedStock) || parsedStock < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Stock must be a valid non-negative number.",
                });
            }
            product.stock = parsedStock;
        }

        if (isActive !== undefined) {
            product.isActive = isActive;
        }

        await product.save();

        res.status(200).json({
            success: true,
            message: "Product updated successfully.",
            product,
        });
    } catch (error) {
        console.error("Update Product Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating product.",
        });
    }
};

const toggleProductStatus = async (req, res) => {
    try {
        const { productId } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false.",
            });
        }

        const product = await Product.findById(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        product.isActive = isActive;
        await product.save();

        res.status(200).json({
            success: true,
            message: isActive
                ? "Product activated successfully."
                : "Product deactivated successfully.",
            product,
        });
    } catch (error) {
        console.error("Toggle Product Status Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while updating product status.",
        });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid product ID.",
            });
        }

        const product = await Product.findByIdAndDelete(productId);
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Product deleted successfully.",
        });
    } catch (error) {
        console.error("Delete Product Error:", error);
        res.status(500).json({
            success: false,
            message: "Server error while deleting product.",
        });
    }
};

module.exports = {
    createProduct,
    getAllProducts,
    getProductById,
    getBrands,
    updateProduct,
    toggleProductStatus,
    deleteProduct,
};
