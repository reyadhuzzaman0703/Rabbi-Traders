const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("../models/User");
const Category = require("../models/Category");
const Product = require("../models/Product");
const Cart = require("../models/Cart");
const Order = require("../models/Order");
const Payment = require("../models/Payment");
const InventoryLog = require("../models/InventoryLog");
const ServiceRequest = require("../models/ServiceRequest");
const Enquiry = require("../models/Enquiry");
const LabourProfile = require("../models/LabourProfile");
const { normalizeBangladeshiPhone, isValidBangladeshiPhone } = require("../utils/phone");

async function resetForProduction() {
  if (!process.argv.includes("--confirm")) {
    console.error("Safety stop: Pass --confirm to wipe sample/test data for production.");
    console.error("Example: node utils/resetForProduction.js --confirm --admin-phone=01XXXXXXXXX --admin-pass=StrongPass123 --admin-name=\"Rabbi Traders Admin\"");
    process.exit(1);
  }

  const phoneArg = process.argv.find((a) => a.startsWith("--admin-phone="))?.split("=")[1];
  const passArg = process.argv.find((a) => a.startsWith("--admin-pass="))?.split("=")[1];
  const nameArg = process.argv.find((a) => a.startsWith("--admin-name="))?.split("=")[1] || "Rabbi Traders Admin";

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB...");

  await Promise.all([
    Product.deleteMany({}),
    Category.deleteMany({}),
    Cart.deleteMany({}),
    Order.deleteMany({}),
    Payment.deleteMany({}),
    InventoryLog.deleteMany({}),
    ServiceRequest.deleteMany({}),
    Enquiry.deleteMany({}),
    LabourProfile.deleteMany({}),
    User.deleteMany({}),
  ]);

  console.log("All sample/test collections cleared.");

  if (phoneArg && passArg) {
    const normalizedPhone = normalizeBangladeshiPhone(phoneArg);
    if (!isValidBangladeshiPhone(normalizedPhone)) {
      throw new Error("Invalid Bangladeshi admin phone number.");
    }
    if (passArg.length < 6) {
      throw new Error("Admin password must be at least 6 characters.");
    }
    const hashedPassword = await bcrypt.hash(passArg, 10);
    await User.create({
      name: nameArg,
      phone: normalizedPhone,
      password: hashedPassword,
      role: "admin",
      isActive: true,
    });
    console.log(`Production admin created: ${normalizedPhone}`);
  } else {
    console.log("No --admin-phone/--admin-pass provided. Register via /register and promote to admin.");
  }

  await mongoose.disconnect();
  console.log("Production reset complete.");
}

resetForProduction().catch((err) => {
  console.error("Reset failed:", err.message);
  process.exit(1);
});
