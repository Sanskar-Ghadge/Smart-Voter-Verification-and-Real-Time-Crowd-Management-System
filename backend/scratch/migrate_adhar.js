const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Voter = require("../models/Voter");

async function runMigration() {
  try {
    console.log("Starting Aadhaar migration backfill...");
    await connectDB();

    // Find all voters in the database
    const allVoters = await Voter.find({});
    console.log(`Found ${allVoters.length} total voters in the database.`);

    const votersNeedingAdhar = allVoters.filter(v => !v.adharCard);
    console.log(`Found ${votersNeedingAdhar.length} voters that lack an Aadhaar number.`);

    if (votersNeedingAdhar.length === 0) {
      console.log("No voters need backfilling. All set!");
      return;
    }

    // Load existing Aadhaar numbers to avoid collisions
    const existingAdhars = new Set();
    allVoters.forEach(v => {
      if (v.adharCard) {
        existingAdhars.add(v.adharCard);
      }
    });

    let updatedCount = 0;
    for (const voter of votersNeedingAdhar) {
      // Generate a unique 12-digit Aadhaar number
      let mockAdhar = "";
      for (let i = 0; i < 12; i++) {
        mockAdhar += Math.floor(Math.random() * 10);
      }

      while (existingAdhars.has(mockAdhar)) {
        mockAdhar = "";
        for (let i = 0; i < 12; i++) {
          mockAdhar += Math.floor(Math.random() * 10);
        }
      }

      existingAdhars.add(mockAdhar);

      // Save to database
      voter.adharCard = mockAdhar;
      await voter.save();
      updatedCount++;
      console.log(` - Backfilled [${voter.voterId}] ${voter.name} with mock Aadhaar: ${mockAdhar}`);
    }

    console.log(`\nMigration completed successfully! 🎉 Backfilled ${updatedCount} voters.`);
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from database.");
    process.exit(0);
  }
}

runMigration();
