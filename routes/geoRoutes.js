
const express = require("express");
const router = express.Router();

const {
    findNearbyDeliveries
} = require("../controllers/geoController");

router.get("/nearby", findNearbyDeliveries);

module.exports = router;
