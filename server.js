
const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

dotenv.config();

const connectDB = require("./config/database");

const app = express();

app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan("dev"));

const userRoutes = require("./routes/userRoutes");
const deliveryRoutes = require("./routes/deliveryRoutes");
app.use("/api/users", userRoutes);
app.use("/api/deliveries", deliveryRoutes);

const geoRoutes = require("./routes/geoRoutes");
app.use("/api/geo", geoRoutes);

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Smart City Logistics API is running!"
    });
});

const startServer = async () => {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

startServer();
