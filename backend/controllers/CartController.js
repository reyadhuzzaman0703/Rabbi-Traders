const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

const CART_PRODUCT_FIELDS = "name slug brand unit originalPrice discountPrice stock images isActive tileSpecs";

const formatCartResponse = (cart) => {
    const validItems = (cart?.items || []).filter((item) => item.product && item.product.isActive);
    let subtotal = 0;
    let originalTotal = 0;
    let totalItems = 0;

    validItems.forEach((item) => {
        const unitPrice = item.product.discountPrice ?? item.product.originalPrice;
        subtotal += unitPrice * item.quantity;
        originalTotal += item.product.originalPrice * item.quantity;
        totalItems += item.quantity;
    });

    return {
        _id: cart?._id,
        user: cart?.user,
        items: validItems,
        totalItems,
        originalTotal,
        subtotal,
        totalDiscount: Math.max(0, originalTotal - subtotal),
    };
};

const getCart = async (req, res) => {
    try {
        let cart = await Cart.findOne({ user: req.user.userId }).populate(
            "items.product",
            CART_PRODUCT_FIELDS
        );

        if (!cart) {
            cart = await Cart.create({ user: req.user.userId, items: [] });
        }

        return res.status(200).json({
            success: true,
            cart: formatCartResponse(cart),
        });
    } catch (error) {
        console.error("Get Cart Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error while fetching cart.",
        });
    }
};

const addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;

        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Valid product ID is required.",
            });
        }

        const parsedQty = Number(quantity);
        if (!Number.isInteger(parsedQty) || parsedQty < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer.",
            });
        }

        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found or inactive.",
            });
        }

        if (product.stock < parsedQty) {
            return res.status(400).json({
                success: false,
                message: "Insufficient product stock.",
            });
        }

        let cart = await Cart.findOne({ user: req.user.userId });

        if (!cart) {
            cart = new Cart({
                user: req.user.userId,
                items: [],
            });
        }

        const existingItem = cart.items.find(
            (item) => item.product.toString() === productId
        );

        if (existingItem) {
            const newQuantity = existingItem.quantity + parsedQty;

            if (newQuantity > product.stock) {
                return res.status(400).json({
                    success: false,
                    message: "Requested quantity exceeds available stock.",
                });
            }

            existingItem.quantity = newQuantity;
        } else {
            cart.items.push({
                product: productId,
                quantity: parsedQty,
            });
        }

        await cart.save();
        await cart.populate("items.product", CART_PRODUCT_FIELDS);

        return res.status(200).json({
            success: true,
            message: "Product added to cart successfully.",
            cart: formatCartResponse(cart),
        });
    } catch (error) {
        console.error("Add To Cart Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error while adding product to cart.",
        });
    }
};

const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Valid product ID is required.",
            });
        }

        const parsedQty = Number(quantity);
        if (!Number.isInteger(parsedQty) || parsedQty < 1) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer.",
            });
        }

        const product = await Product.findOne({ _id: productId, isActive: true });
        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found or inactive.",
            });
        }

        if (parsedQty > product.stock) {
            return res.status(400).json({
                success: false,
                message: "Requested quantity exceeds available stock.",
            });
        }

        const cart = await Cart.findOne({ user: req.user.userId });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found.",
            });
        }

        const item = cart.items.find((i) => i.product.toString() === productId);
        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Product not found in cart.",
            });
        }

        item.quantity = parsedQty;
        await cart.save();
        await cart.populate("items.product", CART_PRODUCT_FIELDS);

        return res.status(200).json({
            success: true,
            message: "Cart updated successfully.",
            cart: formatCartResponse(cart),
        });
    } catch (error) {
        console.error("Update Cart Item Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error while updating cart.",
        });
    }
};

const removeCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Valid product ID is required.",
            });
        }

        const cart = await Cart.findOne({ user: req.user.userId });
        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found.",
            });
        }

        cart.items = cart.items.filter((i) => i.product.toString() !== productId);
        await cart.save();
        await cart.populate("items.product", CART_PRODUCT_FIELDS);

        return res.status(200).json({
            success: true,
            message: "Item removed from cart.",
            cart: formatCartResponse(cart),
        });
    } catch (error) {
        console.error("Remove Cart Item Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error while removing item from cart.",
        });
    }
};

const clearCart = async (req, res) => {
    try {
        const cart = await Cart.findOneAndUpdate(
            { user: req.user.userId },
            { items: [] },
            { new: true }
        );

        return res.status(200).json({
            success: true,
            message: "Cart cleared successfully.",
            cart: formatCartResponse(cart || { user: req.user.userId, items: [] }),
        });
    } catch (error) {
        console.error("Clear Cart Error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error while clearing cart.",
        });
    }
};

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
};
