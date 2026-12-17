
const mongoose = require("mongoose");

const deliverySchema = new mongoose.Schema(
    {
        customer: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        deliveryAgent: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        pickupLocation: {
            address: {
                type: String,
                required: true
            },
            coordinates: {
                type: {
                    type: String,
                    enum: ["Point"],
                    default: "Point"
                },
                coordinates: {
                    type: [Number],
                    required: true
                }
            }
        },

        deliveryLocation: {
            address: {
                type: String,
                required: true
            },
            coordinates: {
                type: {
                    type: String,
                    enum: ["Point"],
                    default: "Point"
                },
                coordinates: {
                    type: [Number],
                    required: true
                }
            }
        },

        status: {
            type: String,
            enum: [
                "pending",
                "assigned",
                "picked_up",
                "in_transit",
                "delivered",
                "cancelled"
            ],
            default: "pending"
        },

        // NEW: Store the complete delivery status timeline
        statusHistory: [
            {
                status: {
                    type: String,
                    enum: [
                        "pending",
                        "assigned",
                        "picked_up",
                        "in_transit",
                        "delivered",
                        "cancelled"
                    ],
                    required: true
                },

                changedAt: {
                    type: Date,
                    default: Date.now
                },

                note: {
                    type: String,
                    default: ""
                }
            }
        ],

        deliveryFee: {
            type: Number,
            required: true,
            min: 0
        }
    },
    { timestamps: true }
);

// Geospatial indexes
deliverySchema.index({
    "pickupLocation.coordinates": "2dsphere"
});

deliverySchema.index({
    "deliveryLocation.coordinates": "2dsphere"
});

// Status index
deliverySchema.index({ status: 1 });

// Compound index
deliverySchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("Delivery", deliverySchema);
