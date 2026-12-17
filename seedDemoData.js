
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("./models/User");
const Delivery = require("./models/Delivery");

const TARGET_CUSTOMERS = 100;
const TARGET_AGENTS = 25;

const customerAddresses = [
  "F-6 Markaz, Islamabad",
  "F-7, Islamabad",
  "F-8, Islamabad",
  "G-6, Islamabad",
  "G-7, Islamabad",
  "G-9, Islamabad",
  "G-10, Islamabad",
  "I-8, Islamabad",
  "I-9, Islamabad",
  "Blue Area, Islamabad",
  "E-11, Islamabad",
  "DHA Phase 2, Islamabad",
  "Bahria Town, Rawalpindi",
  "Satellite Town, Rawalpindi",
  "PWD Housing Society, Islamabad",
  "Gulberg Greens, Islamabad"
];

async function createMissingUsers(role, targetCount) {
  let users = await User.find({ role }).sort({ email: 1 });

  let sequence = 1;

  while (users.length < targetCount) {
    const isCustomer = role === "customer";
    const prefix = isCustomer ? "customer" : "rider";

    const email = `${prefix}${String(sequence).padStart(3, "0")}@example.com`;

    const existing = await User.findOne({ email });

    if (!existing) {
      const name = isCustomer
        ? `Demo Customer ${String(sequence).padStart(3, "0")}`
        : `Demo Rider ${String(sequence).padStart(3, "0")}`;

      const user = new User({
        name,
        email,
        password: "Demo@12345",
        role,
        phone: `+92-300-000-${String(sequence).padStart(4, "0")}`,
        address: customerAddresses[
          (sequence - 1) % customerAddresses.length
        ],
        isActive: true
      });

      await user.save();

      console.log(`Created ${role}: ${email}`);
    }

    sequence++;
    users = await User.find({ role }).sort({ email: 1 });
  }

  return users;
}

async function seedDemoData() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Connected to logisticsDB.");

    // Preserve existing users and add missing accounts.
    const customers = await createMissingUsers(
      "customer",
      TARGET_CUSTOMERS
    );

    const agents = await createMissingUsers(
      "delivery_agent",
      TARGET_AGENTS
    );

    console.log(`Customers available: ${customers.length}`);
    console.log(`Delivery agents available: ${agents.length}`);

    // Load existing deliveries without changing their other fields.
    const deliveries = await Delivery.find()
      .select("_id status")
      .sort({ _id: 1 })
      .lean();

    if (deliveries.length === 0) {
      throw new Error("No delivery records found.");
    }

    const operations = deliveries.map((delivery, index) => {
      const customer = customers[index % customers.length];

      // Pending deliveries remain unassigned.
      // All other statuses receive a valid delivery agent.
      const deliveryAgent =
        delivery.status === "pending"
          ? null
          : agents[index % agents.length]._id;

      return {
        updateOne: {
          filter: { _id: delivery._id },
          update: {
            $set: {
              customer: customer._id,
              deliveryAgent
            }
          }
        }
      };
    });

    const result = await Delivery.bulkWrite(operations);

    console.log("\nDelivery references updated.");
    console.log(`Matched: ${result.matchedCount}`);
    console.log(`Modified: ${result.modifiedCount}`);

    // Verify final counts.
    const customerCount = await User.countDocuments({
      role: "customer"
    });

    const agentCount = await User.countDocuments({
      role: "delivery_agent"
    });

    const deliveryCount = await Delivery.countDocuments();

    const unassignedCount = await Delivery.countDocuments({
      deliveryAgent: null
    });

    console.log("\n========== FINAL DATABASE SUMMARY ==========");
    console.log(`Customers: ${customerCount}`);
    console.log(`Delivery agents: ${agentCount}`);
    console.log(`Deliveries: ${deliveryCount}`);
    console.log(`Unassigned deliveries: ${unassignedCount}`);
    console.log("=============================================");

  } catch (error) {
    console.error("Seeding failed:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Database connection closed.");
  }
}

seedDemoData();
