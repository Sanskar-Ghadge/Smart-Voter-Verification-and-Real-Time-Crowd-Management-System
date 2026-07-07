require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Voter = require("./models/Voter");
const bcrypt = require("bcryptjs");

const MALE_NAMES = [
  "Aarav", "Aditya", "Akash", "Amit", "Anil", "Arjun", "Deepak", "Dev", "Gaurav", "Harish", 
  "Ishaan", "Kabir", "Karan", "Kunal", "Manish", "Nikhil", "Pranav", "Rahul", "Rajesh", 
  "Rohan", "Sanjay", "Sanskar", "Siddharth", "Sumit", "Vikram", "Vivek", "Vijay", "Yash",
  "Abhishek", "Aman", "Bhupesh", "Chaitanya", "Dinesh", "Ganesh", "Himanshu", "Jatin",
  "Kartik", "Lalit", "Mayank", "Nitin", "Pankaj", "Raman", "Sandeep", "Tarun", "Umesh"
];

const FEMALE_NAMES = [
  "Aanya", "Aditi", "Ananya", "Anjali", "Asha", "Divya", "Esha", "Isha", "Kavita", "Meera", 
  "Neha", "Nisha", "Pooja", "Priya", "Riya", "Sanya", "Shreya", "Sneha", "Tanvi", "Vidya",
  "Akanksha", "Bhavna", "Chitra", "Deepa", "Garima", "Harini", "Jyoti", "Kiran", "Lata",
  "Manju", "Nidhi", "Payal", "Rashmi", "Savitri", "Urmila", "Varsha", "Yashika"
];

const SURNAMES = [
  "Ghadge", "Sharma", "Verma", "Gupta", "Patel", "Mehta", "Singh", "Joshi", "Rao", "Nair", 
  "Iyer", "Kumar", "Shinde", "Patil", "Deshmukh", "Kulkarni", "Bhatt", "Reddy", "Choudhury", 
  "Das", "Sen", "Roy", "Mishra", "Pandey", "Trivedi", "Banerjee", "Chatterjee", "Mukherjee",
  "Dubey", "Dwivedi", "Saxena", "Sinha", "Prasad", "Jha", "Thakur", "Yadav", "Rathore"
];

async function seed() {
  try {
    console.log("Connecting to MongoDB...");
    await connectDB();

    console.log("Deleting old generated test accounts...");
    // We only delete voters whose emails end with '@example.com' to preserve user accounts like '@gmail.com'
    const deleteResult = await Voter.deleteMany({ email: { $regex: /@example\.com$/i } });
    console.log(`Removed ${deleteResult.deletedCount} old test accounts.`);

    console.log("Generating password hash (password123)...");
    const hashedPassword = await bcrypt.hash("password123", 10);

    const votersToInsert = [];
    const count = 250;
    const usedEmails = new Set();
    const usedVoterIds = new Set();
    const usedAdhars = new Set();

    // Fetch existing emails & voter IDs from database to guarantee absolute uniqueness
    const existingVoters = await Voter.find({}, { email: 1, voterId: 1, adharCard: 1 });
    existingVoters.forEach(v => {
      if (v.email) usedEmails.add(v.email.toLowerCase());
      if (v.voterId) usedVoterIds.add(v.voterId.toUpperCase());
      if (v.adharCard) usedAdhars.add(v.adharCard);
    });

    console.log(`Generating ${count} unique voter records...`);

    let i = 0;
    while (votersToInsert.length < count) {
      i++;
      // Determine gender randomly
      const isMale = Math.random() > 0.5;
      const firstName = isMale 
        ? MALE_NAMES[Math.floor(Math.random() * MALE_NAMES.length)]
        : FEMALE_NAMES[Math.floor(Math.random() * FEMALE_NAMES.length)];
      const surname = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
      
      const name = `${firstName} ${surname}`;
      
      // Construct unique email
      let emailBase = `${firstName.toLowerCase()}.${surname.toLowerCase()}`;
      let email = `${emailBase}@example.com`;
      let emailCounter = 1;
      while (usedEmails.has(email)) {
        email = `${emailBase}${emailCounter}@example.com`;
        emailCounter++;
      }
      usedEmails.add(email);

      // Construct unique Voter ID
      let voterIdNum = Math.floor(100000 + Math.random() * 900000);
      let voterId = `VOTE${voterIdNum}`;
      while (usedVoterIds.has(voterId)) {
        voterIdNum = Math.floor(100000 + Math.random() * 900000);
        voterId = `VOTE${voterIdNum}`;
      }
      usedVoterIds.add(voterId);

      // Construct unique Aadhaar Card number (12 digits)
      let adharCard = "";
      for (let d = 0; d < 12; d++) {
        adharCard += Math.floor(Math.random() * 10);
      }
      while (usedAdhars.has(adharCard)) {
        adharCard = "";
        for (let d = 0; d < 12; d++) {
          adharCard += Math.floor(Math.random() * 10);
        }
      }
      usedAdhars.add(adharCard);

      // Randomly pre-mark 15% as having voted to make analytics dashboards look premium and active
      const hasVoted = Math.random() < 0.15;

      votersToInsert.push({
        name,
        email,
        voterId,
        adharCard,
        password: hashedPassword,
        boothId: "", // Unassigned initially so the user can test auto-distribute
        hasVoted,
        role: "voter"
      });
    }

    console.log(`Inserting ${count} voter records into the database...`);
    await Voter.insertMany(votersToInsert);
    console.log("Seeding completed successfully! 🎉");
    
    // Print a quick summary of first 5 generated voters as a demo
    console.log("\nSample of Seeded Voters:");
    for (let k = 0; k < 5; k++) {
      const v = votersToInsert[k];
      console.log(` - [${v.voterId}] ${v.name} | Email: ${v.email} | Aadhaar: ${v.adharCard} | Default Password: password123 | HasVoted: ${v.hasVoted}`);
    }

  } catch (error) {
    console.error("Seeding failed with error:", error);
  } finally {
    await mongoose.disconnect();
    console.log("\nDisconnected from database.");
    process.exit(0);
  }
}

seed();
