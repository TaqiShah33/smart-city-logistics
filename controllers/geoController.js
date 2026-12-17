
const Delivery = require("../models/Delivery");

// Find deliveries near a GPS location
const findNearbyDeliveries = async (req, res) => {
    try {
        const longitude = Number(req.query.longitude);
        const latitude = Number(req.query.latitude);
        const maxDistance = Number(req.query.maxDistance || 5000);

        if (
            !Number.isFinite(longitude) ||
            !Number.isFinite(latitude) ||
            longitude < -180 ||
            longitude > 180 ||
            latitude < -90 ||
            latitude > 90 ||
            !Number.isFinite(maxDistance) ||
            maxDistance <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide valid longitude, latitude and maxDistance."
            });
        }

        const deliveries = await Delivery.find({
            "pickupLocation.coordinates": {
                $near: {
                    $geometry: {
                        type: "Point",
                        coordinates: [longitude, latitude]
                    },
                    $maxDistance: maxDistance
                }
            }
        }).populate("customer", "name email")
          .populate("deliveryAgent", "name email");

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

module.exports = { findNearbyDeliveries };
