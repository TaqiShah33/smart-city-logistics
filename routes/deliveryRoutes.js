
const express = require("express");
const router = express.Router();

const {
    createDelivery,
    getDeliveries,
    getDeliveryById,
    getDeliveryHistory,
    updateDelivery,
    deleteDelivery,
    getDeliveryReports,
    getAgentPerformance
} = require("../controllers/deliveryController");

// CREATE delivery
router.post("/", createDelivery);

// GET all deliveries
router.get("/", getDeliveries);

// GET reports
router.get("/reports", getDeliveryReports);

// GET agent performance
router.get("/agent-performance", getAgentPerformance);

// GET delivery status history
router.get("/:id/history", getDeliveryHistory);

// GET one delivery
router.get("/:id", getDeliveryById);

// UPDATE delivery
router.put("/:id", updateDelivery);

// DELETE delivery
router.delete("/:id", deleteDelivery);

module.exports = router;
