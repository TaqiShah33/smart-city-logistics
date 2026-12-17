
const Delivery = require("../models/Delivery");

// CREATE a delivery
const createDelivery = async (req, res) => {
    try {
        const initialStatus = req.body.status || "pending";

        const delivery = await Delivery.create({
            ...req.body,
            statusHistory: [
                {
                    status: initialStatus,
                    changedAt: new Date(),
                    note: "Delivery created"
                }
            ]
        });

        const populatedDelivery = await Delivery.findById(delivery._id)
            .populate("customer", "name email")
            .populate("deliveryAgent", "name email");

        res.status(201).json({
            success: true,
            message: "Delivery created successfully",
            data: populatedDelivery
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// GET all deliveries
const getDeliveries = async (req, res) => {
    try {
        const deliveries = await Delivery.find()
            .populate("customer", "name email")
            .populate("deliveryAgent", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: deliveries.length,
            data: deliveries
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET one delivery
const getDeliveryById = async (req, res) => {
    try {
        const delivery = await Delivery.findById(req.params.id)
            .populate("customer", "name email")
            .populate("deliveryAgent", "name email");

        if (!delivery) {
            return res.status(404).json({
                success: false,
                message: "Delivery not found"
            });
        }

        res.status(200).json({
            success: true,
            data: delivery
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// GET delivery status history
const getDeliveryHistory = async (req, res) => {
    try {
        const delivery = await Delivery.findById(req.params.id)
            .select("status statusHistory");

        if (!delivery) {
            return res.status(404).json({
                success: false,
                message: "Delivery not found"
            });
        }

        res.status(200).json({
            success: true,
            count: delivery.statusHistory.length,
            data: {
                currentStatus: delivery.status,
                history: delivery.statusHistory
            }
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// UPDATE a delivery
const updateDelivery = async (req, res) => {
    try {
        const allowedFields = [
            "deliveryAgent",
            "status",
            "deliveryFee"
        ];

        const delivery = await Delivery.findById(req.params.id);

        if (!delivery) {
            return res.status(404).json({
                success: false,
                message: "Delivery not found"
            });
        }

        const previousStatus = delivery.status;

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                delivery[field] = req.body[field];
            }
        }

        // Record history only when status actually changes
        if (
            req.body.status !== undefined &&
            req.body.status !== previousStatus
        ) {
            delivery.statusHistory.push({
                status: req.body.status,
                changedAt: new Date(),
                note: req.body.note || `Status changed from ${previousStatus} to ${req.body.status}`
            });
        }

        await delivery.save();

        res.status(200).json({
            success: true,
            message: "Delivery updated successfully",
            data: delivery
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// DELETE a delivery
const deleteDelivery = async (req, res) => {
    try {
        const delivery = await Delivery.findByIdAndDelete(req.params.id);

        if (!delivery) {
            return res.status(404).json({
                success: false,
                message: "Delivery not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Delivery deleted successfully"
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// GET delivery reports using MongoDB aggregation
const getDeliveryReports = async (req, res) => {
    try {
        const reports = await Delivery.aggregate([
            {
                $facet: {
                    overview: [
                        {
                            $group: {
                                _id: null,
                                totalDeliveries: { $sum: 1 },
                                totalRevenue: { $sum: "$deliveryFee" },
                                deliveredCount: {
                                    $sum: {
                                        $cond: [
                                            { $eq: ["$status", "delivered"] },
                                            1,
                                            0
                                        ]
                                    }
                                },
                                deliveredRevenue: {
                                    $sum: {
                                        $cond: [
                                            { $eq: ["$status", "delivered"] },
                                            "$deliveryFee",
                                            0
                                        ]
                                    }
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                totalDeliveries: 1,
                                totalRevenue: 1,
                                deliveredCount: 1,
                                deliveredRevenue: 1
                            }
                        }
                    ],
                    statusBreakdown: [
                        {
                            $group: {
                                _id: "$status",
                                count: { $sum: 1 },
                                totalFees: { $sum: "$deliveryFee" },
                                averageFee: { $avg: "$deliveryFee" }
                            }
                        },
                        {
                            $sort: { count: -1 }
                        }
                    ]
                }
            }
        ]);

        const result = reports[0];

        res.status(200).json({
            success: true,
            data: {
                overview: result.overview[0] || {
                    totalDeliveries: 0,
                    totalRevenue: 0,
                    deliveredCount: 0,
                    deliveredRevenue: 0
                },
                statusBreakdown: result.statusBreakdown
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// GET delivery agent performance using MongoDB aggregation
const getAgentPerformance = async (req, res) => {
    try {
        const performance = await Delivery.aggregate([
            {
                $match: {
                    deliveryAgent: { $ne: null }
                }
            },
            {
                $group: {
                    _id: "$deliveryAgent",
                    totalDeliveries: { $sum: 1 },
                    completedDeliveries: {
                        $sum: {
                            $cond: [
                                { $eq: ["$status", "delivered"] },
                                1,
                                0
                            ]
                        }
                    },
                    activeDeliveries: {
                        $sum: {
                            $cond: [
                                {
                                    $in: [
                                        "$status",
                                        ["assigned", "picked_up", "in_transit"]
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "agent"
                }
            },
            {
                $unwind: "$agent"
            },
            {
                $project: {
                    _id: 0,
                    agentId: "$agent._id",
                    name: "$agent.name",
                    email: "$agent.email",
                    totalDeliveries: 1,
                    completedDeliveries: 1,
                    activeDeliveries: 1
                }
            },
            {
                $sort: {
                    totalDeliveries: -1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            count: performance.length,
            data: performance
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createDelivery,
    getDeliveries,
    getDeliveryById,
    getDeliveryHistory,
    updateDelivery,
    deleteDelivery,
    getDeliveryReports,
    getAgentPerformance
};
