const mongoose = require("mongoose")

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  voterId: String,
  adharCard: String,
  boothId: String,
  hasVoted: { type: Boolean, default: false },
  profilePic: String // Base64 encoded image
})

module.exports = mongoose.model("User", userSchema, "voters")