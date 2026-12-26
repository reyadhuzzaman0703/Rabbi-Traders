const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const authRoutes = require("./routes/AuthRoutes");
const userRoutes = require("./routes/UserRoutes");
const categoryRoutes = require("./routes/CategoryRoutes");
const productRoutes = require("./routes/ProductRoutes");
const cartRoutes = require("./routes/CartRoutes");
const orderRoutes = require("./routes/OrderRoutes");
const paymentRoutes = require("./routes/PaymentRoutes");
const inventoryRoutes = require("./routes/InventoryRoutes");
const serviceRoutes = require("./routes/ServiceRoutes");
const adminRoutes = require("./routes/AdminRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/ErrorMiddleware");

require("dotenv").config();

const connectDB = require("./config/db");

const app = express();

const PORT = process.env.PORT || 5000;

// ==================== MIDDLEWARE ====================

app.use(cors());
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/admin", adminRoutes);

// ==================== TEST ROUTE ====================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Rabbi Traders Backend is running!",
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

// Database
connectDB();

// ==================== SERVER ====================

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});