const mongoose = require("mongoose");

const tileSpecsSchema = new mongoose.Schema(
    {
        isTile: {
            type: Boolean,
            default: false,
        },
        length: {
            type: Number,
            min: 0,
        },
        width: {
            type: Number,
            min: 0,
        },
        dimensionUnit: {
            type: String,
            enum: ["inch", "cm", "mm", "ft"],
            default: "inch",
        },
        piecesPerBox: {
            type: Number,
            min: 1,
        },
        coveragePerBox: {
            type: Number,
            min: 0,
        },
        pricePerSqFt: {
            type: Number,
            min: 0,
        },
    },
    { _id: false }
);

const productSchema = new mongoose.Schema(
    {
        // Product basic information
        name: {
            type: String,
            required: true,
            trim: true,
        },

        slug: {
            type: String,
            unique: true,
            sparse: true,
            lowercase: true,
            trim: true,
        },

        sku: {
            type: String,
            unique: true,
            sparse: true,
            trim: true,
        },

        description: {
            type: String,
            trim: true,
        },

        // Product belongs to a subcategory
        // Parent category can be found through the subcategory
        subcategory: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true,
        },

        // Brand
        brand: {
            type: String,
            trim: true,
        },

        // Unit of measurement
        unit: {
            type: String,
            enum: ["Piece", "Box", "Square Feet", "Square Meter", "Set", "Unit"],
            default: "Piece",
        },

        // Pricing
        costPrice: {
            type: Number,
            min: 0,
            default: 0,
        },

        originalPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        discountPercentage: {
            type: Number,
            default: 0,
            min: 0,
            max: 100,
        },

        // Final selling price
        // Usually calculated from discount percentage,
        // but admin can manually override it.
        discountPrice: {
            type: Number,
            required: true,
            min: 0,
        },

        // true = admin manually changed the calculated price
        isDiscountPriceOverridden: {
            type: Boolean,
            default: false,
        },

        // Inventory
        stock: {
            type: Number,
            required: true,
            min: 0,
            default: 0,
        },

        lowStockThreshold: {
            type: Number,
            min: 0,
            default: 5,
        },

        soldCount: {
            type: Number,
            min: 0,
            default: 0,
        },

        // Product images
        images: [
            {
                type: String,
            },
        ],

        // Physical & warranty attributes
        dimensions: {
            type: String,
            trim: true,
        },

        material: {
            type: String,
            trim: true,
        },

        color: {
            type: String,
            trim: true,
        },

        warranty: {
            type: String,
            trim: true,
        },

        // Tile-specific configuration
        tileSpecs: {
            type: tileSpecsSchema,
            default: () => ({ isTile: false }),
        },

        // Flexible product specifications
        specifications: {
            type: Map,
            of: String,
        },

        isFeatured: {
            type: Boolean,
            default: false,
        },

        // Admin-curated storefront Best Seller flag (keeps real soldCount intact)
        isBestSeller: {
            type: Boolean,
            default: false,
        },

        // Product visibility
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

productSchema.index({ name: "text", brand: "text", description: "text", sku: "text" });

const Product = mongoose.model("Product", productSchema);

module.exports = Product;
