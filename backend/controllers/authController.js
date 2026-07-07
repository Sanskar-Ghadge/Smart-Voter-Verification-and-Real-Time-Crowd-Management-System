const Voter = require("../models/Voter");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Signup controller
exports.signup = async (req, res) => {
  try {
    const { name, email, password, voterId, adharCard } = req.body;

    if (!adharCard) {
      return res.status(400).json({ message: "Aadhaar number is required" });
    }

    if (!/^\d{12}$/.test(adharCard)) {
      return res.status(400).json({ message: "Aadhaar number must be exactly 12 digits" });
    }

    const existingUser = await Voter.findOne({ email });

    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const existingAdhar = await Voter.findOne({ adharCard });

    if (existingAdhar) {
      return res.status(400).json({ message: "Aadhaar number already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const voter = new Voter({
      name,
      email,
      password: hashedPassword,
      voterId,
      adharCard
    });

    await voter.save();

    res.status(201).json({
      message: "Signup successful"
    });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// Login controller
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const voter = await Voter.findOne({ email });

    if (!voter) {
      return res.status(400).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, voter.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid password" });
    }

    // create JWT token
    const token = jwt.sign(
      { id: voter._id, role: voter.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: voter._id,
        name: voter.name,
        email: voter.email,
        voterId: voter.voterId,
        adharCard: voter.adharCard,
        role: voter.role,
        hasVoted: voter.hasVoted
      }
    });

  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};