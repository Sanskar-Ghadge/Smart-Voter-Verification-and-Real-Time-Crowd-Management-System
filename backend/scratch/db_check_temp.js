const mongoose = require("mongoose");
const User = require("../models/User");

async function checkDb() {
  try {
    const mongoUri = "mongodb://sanskarghadge04_db_user:sanskar123@ac-1p9jqet-shard-00-00.vlpcqmf.mongodb.net:27017,ac-1p9jqet-shard-00-01.vlpcqmf.mongodb.net:27017,ac-1p9jqet-shard-00-02.vlpcqmf.mongodb.net:27017/smart-voter?ssl=true&replicaSet=atlas-zrv4ur-shard-0&authSource=admin&appName=sanskar45";
    console.log("Connecting to MongoDB Atlas...");
    await mongoose.connect(mongoUri);
    console.log("Connected successfully!");

    const count = await User.countDocuments();
    console.log("Total users in database:", count);

    const sample = await User.find().limit(5);
    console.log("Sample of 5 users:");
    sample.forEach(v => {
      console.log(` - Name: ${v.name}, Email: ${v.email}, VoterID: ${v.voterId}, HasVoted: ${v.hasVoted}`);
    });
  } catch (err) {
    console.error("Failed:", err);
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected.");
  }
}

checkDb();
