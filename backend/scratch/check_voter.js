const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Voter = require("../models/Voter");

async function checkVoter() {
  try {
    await connectDB();
    const voter = await Voter.findOne({
      $or: [
        { email: "yash.bajad24@vit.edu" },
        { voterId: "78956421" }
      ]
    });
    console.log("Voter document found in database:");
    console.log(JSON.stringify(voter, null, 2));
  } catch (error) {
    console.error("Failed to query voter:", error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

checkVoter();
