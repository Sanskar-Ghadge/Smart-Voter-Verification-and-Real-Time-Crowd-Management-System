const mongoose = require('mongoose');
require('dotenv').config();

async function checkDb() {
  try {
    const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/smartvote";
    console.log("Connecting to MongoDB:", mongoUri);
    await mongoose.connect(mongoUri);
    console.log("Connected successfully!");

    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log("\nCollections in database:");
    collections.forEach(c => console.log(` - ${c.name}`));

    const voters = await mongoose.connection.db.collection('voters').find({}).toArray();
    console.log(`\nDocuments in 'voters' collection (Total: ${voters.length}):`);
    // Print first 5 voters
    voters.slice(0, 5).forEach(v => {
      console.log(` - Name: ${v.name}, Email: ${v.email}, VoterID: ${v.voterId}, HasVoted: ${v.hasVoted}, HasProfilePic: ${!!v.profilePic}`);
    });

  } catch (err) {
    console.error("DB check failed:", err);
  } finally {
    await mongoose.disconnect();
    console.log("\nDisconnected from DB.");
  }
}

checkDb();
