const mongoose = require("mongoose");

const voterSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    required: true,
    unique: true
  },

  password: {
    type: String,
    required: true
  },

  voterId: {
    type: String,
    required: true,
    unique: true
  },

  adharCard: {
    type: String,
    unique: true,
    sparse: true
  },

  boothId: {
    type: String
  },

  hasVoted: {
    type: Boolean,
    default: false
  },

  role: {
    type: String,
    default: "voter"
  }
});

module.exports = mongoose.model("Voter", voterSchema);