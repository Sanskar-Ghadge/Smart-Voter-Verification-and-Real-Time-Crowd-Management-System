const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    console.log("Connecting...");

    await mongoose.connect(process.env.MONGO_URI, {
      family: 4
    });

    console.log("MongoDB Connected");
  } catch (error) {
    console.log("Database connection error:");
    console.log(error.message);
    process.exit(1);
  }
};

module.exports = connectDB;