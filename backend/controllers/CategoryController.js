const Category = require("../models/Category");

// Create Category / Subcategory
const createCategory = async (req, res) => {
    try {
        const {
            name,
            slug,
            parent,
            image,
            description,
            sortOrder,
        } = req.body;

        // Name is required
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category name is required.",
            });
        }

        // Slug is required
        if (!slug || !slug.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category slug is required.",
            });
        }

        const normalizedName = name.trim();
        const normalizedSlug = slug.toLowerCase().trim();

        // If parent is provided, make sure parent category exists
        // If parent is provided, make sure parent category exists
        // and make sure it is a main category (not a subcategory)
        if (parent) {
            const parentCategory = await Category.findById(parent);
        
            if (!parentCategory) {
                return res.status(404).json({
                    success: false,
                    message: "Parent category not found.",
                });
            }
        
            // Prevent creating subcategory under another subcategory
            if (parentCategory.parent !== null) {
                return res.status(400).json({
                    success: false,
                    message: "A subcategory cannot have another subcategory.",
                });
            }
        }

        // Check duplicate name within the same parent
        // Case-insensitive
        const existingName = await Category.findOne({
            parent: parent || null,
            name: {
                $regex: `^${normalizedName.replace(
                    /[.*+?^${}()|[\]\\]/g,
                    "\\$&"
                )}$`,
                $options: "i",
            },
        });

        if (existingName) {
            return res.status(409).json({
                success: false,
                message: "A category with this name already exists here.",
            });
        }

        // Check duplicate slug
        const existingSlug = await Category.findOne({
            slug: normalizedSlug,
        });

        if (existingSlug) {
            return res.status(409).json({
                success: false,
                message: "Category with this slug already exists.",
            });
        }

        // Create category / subcategory
        const category = await Category.create({
            name: normalizedName,
            slug: normalizedSlug,
            parent: parent || null,
            image,
            description,
            sortOrder: sortOrder || 0,
        });

        res.status(201).json({
            success: true,
            message: parent
                ? "Subcategory created successfully."
                : "Category created successfully.",
            category,
        });

    } catch (error) {
        console.error("Create Category Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while creating category.",
        });
    }
};

const getAllCategories = async (req, res) => {
    try {
        const { includeInactive, parent, tree } = req.query;
        const isAdmin = req.user && req.user.role === "admin";
        const filter = {};

        if (!(isAdmin && includeInactive === "true")) {
            filter.isActive = true;
        }

        if (parent === "null") {
            filter.parent = null;
        } else if (parent) {
            filter.parent = parent;
        }

        const categories = await Category.find(filter)
            .sort({ sortOrder: 1, name: 1 })
            .lean();

        if (tree === "true") {
            const mainCategories = categories.filter((c) => !c.parent);
            const subMap = new Map();
            categories
                .filter((c) => c.parent)
                .forEach((sub) => {
                    const key = sub.parent.toString();
                    if (!subMap.has(key)) subMap.set(key, []);
                    subMap.get(key).push(sub);
                });

            const treeData = mainCategories.map((main) => ({
                ...main,
                subcategories: subMap.get(main._id.toString()) || [],
            }));

            return res.status(200).json({
                success: true,
                count: treeData.length,
                categories: treeData,
            });
        }

        res.status(200).json({
            success: true,
            count: categories.length,
            categories,
        });

    } catch (error) {
        console.error("Get All Categories Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while fetching categories.",
        });
    }
};

const getSubcategories = async (req, res) => {
    try {
        const { categoryId } = req.params;

        // Find all subcategories under this category
        const subcategories = await Category.find({
            parent: categoryId,
            isActive: true,
        })
            .sort({ sortOrder: 1, name: 1 })
            .lean();

        res.status(200).json({
            success: true,
            count: subcategories.length,
            subcategories,
        });

    } catch (error) {
        console.error("Get Subcategories Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while fetching subcategories.",
        });
    }
};

const searchCategories = async (req, res) => {
    try {
        const { q, parent } = req.query;

        // Search text is required
        if (!q || !q.trim()) {
            return res.status(400).json({
                success: false,
                message: "Search query is required.",
            });
        }

        const searchText = q.trim();

        // Build search filter
        const filter = {
            isActive: true,

            // Starts-with search, case-insensitive
            name: {
                $regex: `^${searchText.replace(
                    /[.*+?^${}()|[\]\\]/g,
                    "\\$&"
                )}`,
                $options: "i",
            },
        };

        // If parent is provided, search only inside that parent
        if (parent) {
            filter.parent = parent;
        }

        const categories = await Category.find(filter)
            .sort({ sortOrder: 1, name: 1 })
            .limit(10)
            .lean();

        res.status(200).json({
            success: true,
            count: categories.length,
            categories,
        });

    } catch (error) {
        console.error("Search Categories Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while searching categories.",
        });
    }
};

const updateCategory = async (req, res) => {
    try {
        const { categoryId } = req.params;

        const {
            name,
            slug,
            image,
            description,
            isActive,
            sortOrder,
        } = req.body;

        const category = await Category.findById(categoryId);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found.",
            });
        }

        // Update name
        if (name !== undefined) {
            const normalizedName = name.trim();

            if (!normalizedName) {
                return res.status(400).json({
                    success: false,
                    message: "Category name cannot be empty.",
                });
            }

            // Check duplicate name under same parent
            const existingName = await Category.findOne({
                _id: { $ne: categoryId },
                parent: category.parent,
                name: {
                    $regex: `^${normalizedName.replace(
                        /[.*+?^${}()|[\]\\]/g,
                        "\\$&"
                    )}$`,
                    $options: "i",
                },
            });

            if (existingName) {
                return res.status(409).json({
                    success: false,
                    message: "A category with this name already exists here.",
                });
            }

            category.name = normalizedName;
        }

        // Update slug
        if (slug !== undefined) {
            const normalizedSlug = slug.toLowerCase().trim();

            if (!normalizedSlug) {
                return res.status(400).json({
                    success: false,
                    message: "Category slug cannot be empty.",
                });
            }

            const existingSlug = await Category.findOne({
                _id: { $ne: categoryId },
                slug: normalizedSlug,
            });

            if (existingSlug) {
                return res.status(409).json({
                    success: false,
                    message: "Category with this slug already exists.",
                });
            }

            category.slug = normalizedSlug;
        }

        // Update optional fields
        if (image !== undefined) {
            category.image = image;
        }

        if (description !== undefined) {
            category.description = description;
        }

        if (isActive !== undefined) {
            category.isActive = isActive;
        }

        if (sortOrder !== undefined) {
            category.sortOrder = sortOrder;
        }

        await category.save();

        res.status(200).json({
            success: true,
            message: "Category updated successfully.",
            category,
        });

    } catch (error) {
        console.error("Update Category Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while updating category.",
        });
    }
};

const toggleCategoryStatus = async (req, res) => {
    try {
        const { categoryId } = req.params;
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false.",
            });
        }

        const category = await Category.findById(categoryId);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found.",
            });
        }

        category.isActive = isActive;

        await category.save();

        res.status(200).json({
            success: true,
            message: isActive
                ? "Category activated successfully."
                : "Category deactivated successfully.",
            category,
        });

    } catch (error) {
        console.error("Toggle Category Status Error:", error);

        res.status(500).json({
            success: false,
            message: "Server error while updating category status.",
        });
    }
};

module.exports = {
    createCategory,
    getAllCategories,
    getSubcategories,
    searchCategories,
    updateCategory,
    toggleCategoryStatus,
};