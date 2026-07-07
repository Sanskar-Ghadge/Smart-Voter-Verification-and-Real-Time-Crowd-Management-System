# Smart Voter Verification and Real-Time Crowd Management System

A web-based voter identity verification system with real-time crowd density monitoring using YOLOv8 and multi-factor authentication.

A full-stack web application that streamlines voter check-in at polling stations through QR-code-based digital identity passes and OTP-verified two-factor authentication. It integrates a YOLOv8s-powered real-time crowd monitoring pipeline that tracks booth occupancy and detects congestion with a custom IoU-based multi-object tracker. A deterministic algorithm distributes voters across booths to balance queue load, while a Gaussian blur filter protects voter privacy by obscuring facial regions in all streamed video.

---

## Table of Contents

- [Features](#features)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running the Project](#running-the-project)
- [Research Paper](#research-paper)
- [Team](#team)

---

## Features

### Voter Portal
- Voter registration and JWT-based login
- Dynamic QR-coded digital identity pass (encodes email + voter ID from live session)
- Profile photo upload and management
- Live booth occupancy display with color-coded progress bars
  - 🟢 Green — Low density
  - 🟡 Yellow — Moderate density (~15 min wait)
  - 🔴 Red — High density (~35 min wait + congestion alert)
- Multilingual support — English, Hindi, and Marathi

### Officer Panel
- Searchable and filterable voter list (by name, email, voter ID, booth)
- Integrated QR-code scanner for instant voter lookup
- OTP-based two-factor check-in confirmation
- Manual and automated booth assignment
- Visual flagging of already verified voters (duplicate-vote prevention)

### Crowd Monitoring (YOLOv8s)
- Real-time person detection via webcam using YOLOv8s
- Live MJPEG video stream with annotated bounding boxes
  - 🟢 Green — Active tracked individual
  - 🟠 Orange — Occluded individual (within grace period)
  - 🔵 Cyan — Newly detected individual (pending confirmation)
- Custom IoU-based multi-object tracker with occlusion tolerance
- Gaussian blur applied to facial region of every detected person (privacy protection)
- PyQt5 desktop dashboard with 4 real-time Matplotlib charts:
  - People count over time (total / visible / occluded)
  - Spatial density over time
  - Processing FPS
  - Occlusion rate (%)
- CSV session logging and on-demand analytics report generator

### Booth Allocation
- Deterministic 35 / 35 / 30 voter distribution algorithm
- Alphabetically sorted for reproducibility

---

## System Architecture

```
┌─────────────────────────────────────────────┐
│           CLIENT LAYER (React SPA)          │
│   Voter Portal          Officer Panel       │
│   QR Pass · Profile     QR Scan · OTP      │
└──────────────┬──────────────────────────────┘
               │ REST API
┌──────────────▼──────────────────────────────┐
│     TRANSACTION LAYER (Express.js)          │
│   MongoDB (Mongoose)   Nodemailer (SMTP)    │
└──────────────┬──────────────────────────────┘
               │ HTTP Stream / REST
┌──────────────▼──────────────────────────────┐
│       EDGE AI LAYER (Python + Flask)        │
│   OpenCV → YOLOv8s → Custom IoU Tracker    │
│   /crowd (JSON count)   /video (MJPEG)     │
└─────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, Framer Motion |
| Backend | Node.js, Express.js 5, MongoDB, Mongoose |
| Authentication | JWT, bcrypt, Nodemailer (Gmail SMTP) |
| Computer Vision | Python, Flask, OpenCV, Ultralytics YOLOv8s |
| Desktop Dashboard | PyQt5, Matplotlib |
| QR Code | qrcode.react (generation), html5-qrcode (scanning) |

---

## Project Structure

```
├── frontend/               # React 19 + Vite SPA
│   └── src/
│       ├── pages/
│       │   ├── Auth.jsx         # Portal selector
│       │   ├── VoterLogin.jsx   # Voter login
│       │   ├── Signup.jsx       # Voter registration
│       │   ├── VoterProfile.jsx # Profile + QR pass
│       │   ├── OfficerLogin.jsx # Officer login
│       │   ├── OfficerPanel.jsx # Officer dashboard
│       │   ├── Crowd.jsx        # Live crowd monitor
│       │   └── VoterCard.jsx    # Voter card component
│       └── LanguageContext.jsx  # EN / HI / MR support
│
├── backend/                # Node.js + Express API
│   ├── models/
│   │   ├── Voter.js        # Voter schema
│   │   └── User.js         # User + profilePic schema
│   ├── controllers/
│   │   └── authController.js
│   ├── routes/
│   │   └── authRoutes.js
│   ├── utils/
│   │   └── mailer.js       # Nodemailer SMTP setup
│   ├── server.js           # Express server + all API routes
│   └── seed_voters.js      # Seeds 250 synthetic voter records
│
└── Yolo_model/             # Python crowd monitoring
    ├── app.py              # Flask REST API + MJPEG stream (production)
    └── crowd.py            # PyQt5 dashboard + advanced tracker (analysis)
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- Python 3.10+
- MongoDB (local or Atlas)
- A Gmail account with App Password enabled (for OTP email)
- A webcam (for YOLOv8s crowd detection)

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/your-username/smart-voter-verification-crowd-management.git
cd smart-voter-verification-crowd-management
```

**2. Install backend dependencies**

```bash
cd backend
npm install
```

**3. Install frontend dependencies**

```bash
cd ../frontend
npm install
```

**4. Install Python dependencies**

```bash
cd ../Yolo_model
pip install flask opencv-python ultralytics PyQt5 matplotlib pandas numpy
```

---

## Environment Variables

Create a `.env` file inside the `backend/` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
EMAIL_USER=your_gmail_address@gmail.com
EMAIL_PASS=your_gmail_app_password
```

> **Note:** Use a Gmail App Password, not your regular Gmail password. Generate one at: Google Account → Security → 2-Step Verification → App Passwords.

---

## Running the Project

**1. Start the backend**

```bash
cd backend
node server.js
```

**2. Seed the voter database (optional — loads 250 sample voters)**

```bash
cd backend
node seed_voters.js
```

**3. Start the frontend**

```bash
cd frontend
npm run dev
```

**4. Start the crowd monitoring service**

For the live web-integrated stream:
```bash
cd Yolo_model
python app.py
```

For the full desktop analytics dashboard:
```bash
cd Yolo_model
python crowd.py
```

The application will be available at `http://localhost:5173`

---

## Research Paper

This project is the subject of an IEEE conference research paper:

**"A Hybrid Web and Computer-Vision Framework for Voter Identity Verification and Real-Time Crowd Density Monitoring at Polling Stations"**

*Sanskar Ghadge, Om Chaure, Shantanu Chavare, Ayush Gedam*
*Under the guidance of Prof. Ashlesha Sawant*
*Department of Computer Science & Engineering (AI & ML)*
*Vishwakarma Institute of Technology, Pune, India*

---

## Team

| Name | Role |
|---|---|
| Prof. Ashlesha Sawant | Project Guide |
| Sanskar Ghadge | Full-Stack Development, ML Integration |
| Om Chaure | Backend Development, Database Design |
| Shantanu Chavare | Frontend Development, UI/UX |
| Ayush Gedam | Computer Vision, YOLOv8 Pipeline |

---

## License

This project was developed as an academic capstone project at Vishwakarma Institute of Technology, Pune. All rights reserved by the authors.
