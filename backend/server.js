require("dotenv").config();

const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");      // ✅ added import
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const User = require("./models/User");

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));
app.use("/api/auth", authRoutes);

// Connect database
connectDB();

// ✅ Email transporter configuration
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ✅ Temporary OTP storage (in production use Redis or DB)
let otpStore = {};

// ✅ Send OTP API
app.post("/send-otp", async (req, res) => {
  const { email } = req.body;

  const otp = Math.floor(100000 + Math.random() * 900000);
  otpStore[email] = otp;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: "Smart Voter OTP Verification",
      text: `Your OTP is ${otp}`,
    });
    res.json({ message: "OTP sent successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Email failed" });
  }
});

// ✅ Verify OTP and mark as voted
app.post("/verify-otp", async (req, res) => {
  const { email, otp } = req.body;

  if (otpStore[email] == otp) {
    await User.findOneAndUpdate({ email: email }, { hasVoted: true });
    delete otpStore[email];
    res.json({ message: "Vote verified successfully" });
  } else {
    res.status(400).json({ message: "Invalid OTP" });
  }
});

// ✅ Assign individual voter booth
app.put("/users/:id/booth", async (req, res) => {
  try {
    const { boothId } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { boothId },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Auto-distribute voters (35% in Booth 1, 35% in Booth 2, 30% in Booth 3)
app.post("/users/distribute-booths", async (req, res) => {
  try {
    const users = await User.find();
    const total = users.length;
    if (total === 0) {
      return res.status(400).json({ message: "No voters found to distribute" });
    }

    // Sort alphabetically for deterministic ordering
    users.sort((a, b) => (a.name || "").localeCompare(b.name || ""));

    const b1Limit = Math.floor(total * 0.35);
    const b2Limit = Math.floor(total * 0.35);

    const promises = users.map((user, index) => {
      let boothId;
      if (index < b1Limit) {
        boothId = "Booth 1";
      } else if (index < b1Limit + b2Limit) {
        boothId = "Booth 2";
      } else {
        boothId = "Booth 3";
      }
      return User.findByIdAndUpdate(user._id, { boothId });
    });

    await Promise.all(promises);
    res.json({
      message: `Successfully distributed ${total} voters`,
      distribution: {
        booth1: b1Limit,
        booth2: b2Limit,
        booth3: total - b1Limit - b2Limit
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Existing routes (unchanged)
app.get("/", (req, res) => {
  res.send("Smart Voter Backend Running");
});

app.get("/users", async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Get individual voter by email or voter ID
app.get("/user/:email", async (req, res) => {
  try {
    const { email } = req.params;
    const user = await User.findOne({
      $or: [
        { email: { $regex: new RegExp("^" + email + "$", "i") } },
        { voterId: { $regex: new RegExp("^" + email + "$", "i") } }
      ]
    });
    if (!user) {
      return res.status(404).json({ message: "Voter not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Upload/Update voter profile picture (Base64)
app.put("/user/:email/profile-pic", async (req, res) => {
  try {
    const { email } = req.params;
    const { profilePic } = req.body;
    
    const user = await User.findOneAndUpdate(
      { email: { $regex: new RegExp("^" + email + "$", "i") } },
      { profilePic },
      { new: true }
    );
    
    if (!user) {
      return res.status(404).json({ message: "Voter not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Update voter Aadhaar Card
app.put("/user/:email/adhar", async (req, res) => {
  try {
    const { email } = req.params;
    const { adharCard } = req.body;

    if (!adharCard || !/^\d{12}$/.test(adharCard)) {
      return res.status(400).json({ message: "Aadhaar number must be exactly 12 digits" });
    }

    // Check if Aadhaar is already registered to another user
    const existing = await User.findOne({ adharCard, email: { $ne: email } });
    if (existing) {
      return res.status(400).json({ message: "Aadhaar number already registered to another voter" });
    }

    const user = await User.findOneAndUpdate(
      { email: { $regex: new RegExp("^" + email + "$", "i") } },
      { adharCard },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "Voter not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put("/users/:id/vote", async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { hasVoted: true },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get("/test-mail", async (req, res) => {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_USER, // or any test email
      subject: "Test Email",
      text: "Email is working!",
    });
    res.send("Email sent successfully");
  } catch (err) {
    console.log(err);
    res.status(500).send("Email failed");
  }
});

// Server start
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});