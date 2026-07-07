import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FiSearch, FiCheckCircle, FiUser, FiHash } from "react-icons/fi";
import { Html5Qrcode } from "html5-qrcode";
import { API_BASE_URL } from "../config";


function OfficerPanel() {
  // State for real users from backend
  const [users, setUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  // New states for OTP flow
  const [selectedEmail, setSelectedEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [showOtpBox, setShowOtpBox] = useState(false);

  // New states for Booth assignment
  const [selectedBoothFilter, setSelectedBoothFilter] = useState("All");
  const [distributing, setDistributing] = useState(false);

  // QR Scanner States
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState("");
  const html5QrCodeRef = useRef(null);

  // Scanned Voter States
  const [scannedVoter, setScannedVoter] = useState(null);
  const [scannedOtp, setScannedOtp] = useState("");
  const [sendingScannedOtp, setSendingScannedOtp] = useState(false);
  const [scannedOtpError, setScannedOtpError] = useState("");

  // Fetch users function (reusable)
  const fetchUsers = () => {
    fetch(`${API_BASE_URL}/users`)
      .then((res) => res.json())
      .then((data) => {
        setUsers(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  // Fetch users from backend on mount
  useEffect(() => {
    fetchUsers();
  }, []);

  // Send OTP to the voter's email
  const handleSendOtp = async (email) => {
    setSelectedEmail(email);

    try {
      const res = await fetch(`${API_BASE_URL}/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const contentType = res.headers.get("content-type");
      if (!res.ok) {
        let errorMessage = "Failed to send OTP";
        if (contentType && contentType.includes("application/json")) {
          const errorData = await res.json();
          errorMessage = errorData.message || errorMessage;
        } else {
          errorMessage = `Server error: ${res.status} ${res.statusText}`;
        }
        alert(errorMessage);
        return;
      }

      alert("OTP sent to email");
      setShowOtpBox(true);
    } catch (err) {
      console.error(err);
      alert("Server error during OTP transmission");
    }
  };

  // Verify OTP and mark as voted
  const handleVerifyOtp = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: selectedEmail,
          otp: otp,
        }),
      });

      const contentType = res.headers.get("content-type");
      if (!res.ok) {
        let errorMessage = "Invalid OTP";
        if (contentType && contentType.includes("application/json")) {
          const errorData = await res.json();
          errorMessage = errorData.message || errorMessage;
        } else {
          errorMessage = `Server error: ${res.status} ${res.statusText}`;
        }
        alert(errorMessage);
        return;
      }

      alert("Vote Verified Successfully ✅");
      setShowOtpBox(false);
      setOtp("");
      fetchUsers(); // refresh user list
    } catch (err) {
      console.error(err);
      alert("Server error during OTP verification");
    }
  };

  // Auto-distribute voters (35% in Booth 1, 35% in Booth 2, 30% in Booth 3)
  const handleAutoDistribute = async () => {
    setDistributing(true);
    try {
      const res = await fetch(`${API_BASE_URL}/users/distribute-booths`, {
        method: "POST",
      });

      const contentType = res.headers.get("content-type");
      if (!res.ok) {
        let errorMessage = "Failed to auto-distribute voters";
        if (contentType && contentType.includes("application/json")) {
          const errorData = await res.json();
          errorMessage = errorData.message || errorMessage;
        } else {
          errorMessage = `Server error: ${res.status} ${res.statusText}. Please ensure the backend server is restarted and running with the new routes.`;
        }
        alert(errorMessage);
        return;
      }

      if (contentType && contentType.includes("application/json")) {
        const data = await res.json();
        alert(data.message);
      } else {
        alert("Successfully distributed voters");
      }
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("Server error during auto-distribution");
    } finally {
      setDistributing(false);
    }
  };

  // Assign individual voter booth
  const handleAssignBooth = async (userId, boothId) => {
    setUpdatingId(userId);
    try {
      const res = await fetch(`${API_BASE_URL}/users/${userId}/booth`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ boothId: boothId === "Unassigned" ? "" : boothId }),
      });

      const contentType = res.headers.get("content-type");
      if (!res.ok) {
        let errorMessage = "Failed to assign booth";
        if (contentType && contentType.includes("application/json")) {
          const errorData = await res.json();
          errorMessage = errorData.message || errorMessage;
        } else {
          errorMessage = `Server error: ${res.status} ${res.statusText}. Please ensure the backend server is restarted and running with the new routes.`;
        }
        alert(errorMessage);
        return;
      }

      fetchUsers(); // Refresh the list
    } catch (err) {
      console.error(err);
      alert("Server error during booth assignment");
    } finally {
      setUpdatingId(null);
    }
  };

  // QR Code Scanner Handlers
  const startScanner = async () => {
    setScannerError("");
    try {
      const cameras = await Html5Qrcode.getCameras();
      if (cameras && cameras.length > 0) {
        // Use back camera if available, otherwise default to first camera
        const backCamera = cameras.find(c => c.label.toLowerCase().includes("back") || c.label.toLowerCase().includes("environment"));
        const cameraId = backCamera ? backCamera.id : cameras[0].id;
        
        const html5QrCode = new Html5Qrcode("reader");
        html5QrCodeRef.current = html5QrCode;

        await html5QrCode.start(
          cameraId,
          {
            fps: 10,
            qrbox: { width: 220, height: 220 },
          },
          (decodedText, decodedResult) => {
            handleQrCodeScanned(decodedText);
          },
          (errorMessage) => {
            // Keep verbose log silent
          }
        );
      } else {
        setScannerError("No camera input devices detected.");
      }
    } catch (err) {
      console.error("Scanner failed to start:", err);
      setScannerError("Camera permission denied or camera in use.");
    }
  };

  const stopScanner = async () => {
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop();
      } catch (err) {
        console.error("Failed to stop scanner:", err);
      }
      html5QrCodeRef.current = null;
    }
    const readerEl = document.getElementById("reader");
    if (readerEl) {
      readerEl.innerHTML = "";
    }
    setScannerOpen(false);
  };

  const handleQrCodeScanned = async (decodedText) => {
    await stopScanner();
    setScannedVoter(null);
    setScannedOtp("");
    setScannedOtpError("");
    
    try {
      const data = JSON.parse(decodedText);
      const scannedEmail = data.email;

      if (!scannedEmail) {
        alert("Invalid QR Code payload structure.");
        return;
      }

      console.log("Scanned voter metadata:", scannedEmail);

      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/user/${encodeURIComponent(scannedEmail)}`);
      if (!res.ok) {
        alert("Scanned voter record could not be found in the database.");
        setLoading(false);
        return;
      }

      const voter = await res.json();
      setScannedVoter(voter);
      setLoading(false);

      // Auto-trigger OTP send if eligible
      if (!voter.hasVoted) {
        setSendingScannedOtp(true);
        fetch(`${API_BASE_URL}/send-otp`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: voter.email }),
        })
          .then((res) => {
            if (!res.ok) throw new Error("Failed to send OTP");
            return res.json();
          })
          .then(() => {
            setSendingScannedOtp(false);
          })
          .catch((err) => {
            console.error(err);
            setScannedOtpError("Failed to auto-send OTP. Please click Resend OTP.");
            setSendingScannedOtp(false);
          });
      }
    } catch (err) {
      console.error("Error handling QR Scan payload:", err);
      alert("Failed to parse scanned Voter Pass QR. Please present a valid Smart Vote QR Code.");
      setLoading(false);
    }
  };

  const handleResendScannedOtp = async () => {
    if (!scannedVoter) return;
    setSendingScannedOtp(true);
    setScannedOtpError("");
    try {
      const res = await fetch(`${API_BASE_URL}/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: scannedVoter.email }),
      });
      if (!res.ok) throw new Error("Failed to resend OTP");
      alert("OTP Resent Successfully ✉");
    } catch (err) {
      console.error(err);
      setScannedOtpError("Failed to send OTP. Please try again.");
    } finally {
      setSendingScannedOtp(false);
    }
  };

  const handleVerifyScannedOtp = async () => {
    if (!scannedVoter || !scannedOtp.trim()) return;
    setScannedOtpError("");
    try {
      const res = await fetch(`${API_BASE_URL}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: scannedVoter.email,
          otp: scannedOtp.trim(),
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        setScannedOtpError(errorData.message || "Invalid OTP");
        return;
      }

      alert("Voter Identity Approved & Ballot Verified! ✅");
      setScannedVoter(null);
      setScannedOtp("");
      fetchUsers(); // Refresh voters list
    } catch (err) {
      console.error(err);
      setScannedOtpError("Server error during verification. Please try again.");
    }
  };

  // Compute booth stats reactively
  const totalVoters = users.length;
  const booth1Count = users.filter((u) => u.boothId === "Booth 1").length;
  const booth2Count = users.filter((u) => u.boothId === "Booth 2").length;
  const booth3Count = users.filter((u) => u.boothId === "Booth 3").length;
  const unassignedCount = users.filter((u) => !u.boothId || u.boothId === "Unassigned" || u.boothId === "").length;

  // Filter users based on search term and selected booth filter tab
  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      (user.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.voterId || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.email || "").toLowerCase().includes(searchTerm.toLowerCase());

    let matchesBooth = true;
    if (selectedBoothFilter === "Booth 1") {
      matchesBooth = user.boothId === "Booth 1";
    } else if (selectedBoothFilter === "Booth 2") {
      matchesBooth = user.boothId === "Booth 2";
    } else if (selectedBoothFilter === "Booth 3") {
      matchesBooth = user.boothId === "Booth 3";
    } else if (selectedBoothFilter === "Unassigned") {
      matchesBooth = !user.boothId || user.boothId === "" || user.boothId === "Unassigned";
    }

    return matchesSearch && matchesBooth;
  });

  // Statistics from real users
  const votedCount = users.filter((u) => u.hasVoted).length;
  const pendingCount = totalVoters - votedCount;

  // Animation variants for cards
  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.05, duration: 0.3 },
    }),
    exit: { opacity: 0, x: -20 },
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-6 relative overflow-hidden">
      {/* Animated background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header Section */}
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Officer Dashboard
            </h1>
            <p className="text-gray-600 mt-2">Manage voters and booth activity in real-time</p>
          </div>

          {/* Stats Cards */}
          <div className="flex gap-3">
            <div className="bg-white/80 backdrop-blur-sm rounded-xl px-5 py-3 shadow-md border border-white/50">
              <p className="text-sm text-gray-500">Total Voters</p>
              <p className="text-2xl font-bold text-indigo-600">{totalVoters}</p>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-xl px-5 py-3 shadow-md border border-white/50">
              <p className="text-sm text-gray-500">Voted</p>
              <p className="text-2xl font-bold text-green-600">{votedCount}</p>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-xl px-5 py-3 shadow-md border border-white/50">
              <p className="text-sm text-gray-500">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
            </div>
          </div>
        </div>

        {/* Booth distribution metrics and auto-distribute block */}
        <div className="bg-white/80 backdrop-blur-md rounded-2xl p-6 shadow-lg border border-white/50 mb-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex-1">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 inline-block animate-pulse"></span>
              Booth Distribution Status
            </h2>
            <p className="text-sm text-gray-500">
              Manage physical voter allocation across 3 booths. Automatic assignment aligns with a 35% / 35% / 30% balance ratio.
            </p>
            
            {/* Counts display */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div className="bg-blue-50/50 rounded-xl p-3 border border-blue-100 shadow-sm">
                <span className="text-xs text-blue-600 font-semibold block mb-1">Booth 1 (35%)</span>
                <span className="text-2xl font-bold text-blue-700">{booth1Count}</span>
                <span className="text-xs text-gray-500 block">voters ({totalVoters ? Math.round((booth1Count/totalVoters)*100) : 0}%)</span>
              </div>
              <div className="bg-purple-50/50 rounded-xl p-3 border border-purple-100 shadow-sm">
                <span className="text-xs text-purple-600 font-semibold block mb-1">Booth 2 (35%)</span>
                <span className="text-2xl font-bold text-purple-700">{booth2Count}</span>
                <span className="text-xs text-gray-500 block">voters ({totalVoters ? Math.round((booth2Count/totalVoters)*100) : 0}%)</span>
              </div>
              <div className="bg-emerald-50/50 rounded-xl p-3 border border-emerald-100 shadow-sm">
                <span className="text-xs text-emerald-600 font-semibold block mb-1">Booth 3 (30%)</span>
                <span className="text-2xl font-bold text-emerald-700">{booth3Count}</span>
                <span className="text-xs text-gray-500 block">voters ({totalVoters ? Math.round((booth3Count/totalVoters)*100) : 0}%)</span>
              </div>
              <div className="bg-slate-50/50 rounded-xl p-3 border border-slate-200 shadow-sm">
                <span className="text-xs text-slate-600 font-semibold block mb-1">Unassigned</span>
                <span className="text-2xl font-bold text-slate-700">{unassignedCount}</span>
                <span className="text-xs text-gray-500 block">voters ({totalVoters ? Math.round((unassignedCount/totalVoters)*100) : 0}%)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleAutoDistribute}
              disabled={distributing || totalVoters === 0}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold px-6 py-3 rounded-xl shadow-lg hover:shadow-indigo-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 h-fit"
            >
              ⚡ {distributing ? "Distributing..." : "Auto-Distribute Voters"}
            </motion.button>
          </div>
        </div>

        {/* Search Bar & Filtering Tabs Row */}
        <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:max-w-xl">
            <div className="relative flex-1">
              <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg" />
              <input
                type="text"
                placeholder="Search by name, ID, or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 bg-white/80 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-md"
              />
            </div>
            
            <button
              onClick={() => {
                setScannerOpen(true);
                // Start scanner slightly after rendering
                setTimeout(startScanner, 120);
              }}
              className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl font-bold shadow-md hover:shadow-lg hover:shadow-indigo-200 transition-all flex items-center justify-center gap-2 cursor-pointer border border-transparent"
            >
              📷 Scan Digital Pass
            </button>
          </div>

          {/* Booth Filtering Tabs */}
          <div className="flex flex-wrap gap-1 bg-gray-200/50 p-1 rounded-xl border border-gray-200/20 backdrop-blur-sm">
            {[
              { id: "All", label: "All Voters", count: totalVoters },
              { id: "Booth 1", label: "Booth 1", count: booth1Count },
              { id: "Booth 2", label: "Booth 2", count: booth2Count },
              { id: "Booth 3", label: "Booth 3", count: booth3Count },
              { id: "Unassigned", label: "Unassigned", count: unassignedCount },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedBoothFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  selectedBoothFilter === tab.id
                    ? "bg-white text-indigo-600 shadow-sm font-bold"
                    : "text-gray-600 hover:text-indigo-600 hover:bg-white/40"
                }`}
              >
                {tab.label}
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  selectedBoothFilter === tab.id ? "bg-indigo-100 text-indigo-600 font-bold" : "bg-gray-200/80 text-gray-600"
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Voter Cards Grid from Real Users */}
        {loading ? (
          <div className="text-center py-12 bg-white/50 backdrop-blur-sm rounded-2xl">
            <p className="text-gray-500 text-lg">Loading voters...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-12 bg-white/50 backdrop-blur-sm rounded-2xl">
            <p className="text-gray-500 text-lg">No voters found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <AnimatePresence>
              {filteredUsers.map((user, index) => (
                <motion.div
                  key={user._id}
                  custom={index}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  variants={cardVariants}
                  layout
                  className={`bg-white/90 backdrop-blur-sm rounded-2xl p-5 shadow-lg border ${
                    user.hasVoted ? "border-green-200 bg-green-50/30" : "border-white/50"
                  } hover:shadow-xl transition-all flex flex-col justify-between`}
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-full overflow-hidden flex items-center justify-center border border-gray-100 ${
                            user.hasVoted ? "bg-green-100" : "bg-indigo-100"
                          }`}
                        >
                          {user.profilePic ? (
                            <img src={user.profilePic} alt="Avatar" className="w-full h-full object-cover" />
                          ) : (
                            <FiUser className={user.hasVoted ? "text-green-600" : "text-indigo-600"} />
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-800">{user.name}</h3>
                          <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
                            <FiHash className="text-xs" /> {user.voterId}
                          </p>
                        </div>
                      </div>
                      {user.hasVoted && (
                        <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1">
                          <FiCheckCircle /> Voted
                        </span>
                      )}
                    </div>

                    <div className="mt-3 text-sm text-gray-600 font-medium">Email: {user.email}</div>

                    {/* Booth Status Badge and Dropdown Assigner Row */}
                    <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-gray-400">Booth:</span>
                        <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold border transition-all ${
                          user.boothId === "Booth 1"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : user.boothId === "Booth 2"
                            ? "bg-purple-50 text-purple-700 border-purple-200"
                            : user.boothId === "Booth 3"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-50 text-slate-500 border-slate-200"
                        }`}>
                          {user.boothId || "Unassigned"}
                        </span>
                      </div>

                      <select
                        value={user.boothId || ""}
                        onChange={(e) => handleAssignBooth(user._id, e.target.value)}
                        disabled={updatingId === user._id}
                        className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white text-gray-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer shadow-sm hover:border-gray-300 transition-all max-w-[120px]"
                      >
                        <option value="Unassigned">Assign Booth</option>
                        <option value="Booth 1">Booth 1</option>
                        <option value="Booth 2">Booth 2</option>
                        <option value="Booth 3">Booth 3</option>
                      </select>
                    </div>
                  </div>

                  {!user.hasVoted && (
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSendOtp(user.email)}
                      disabled={updatingId === user._id}
                      className={`mt-4 w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all ${
                        updatingId === user._id ? "opacity-70 cursor-not-allowed" : ""
                      }`}
                    >
                      <FiCheckCircle /> {updatingId === user._id ? "Updating..." : "Mark as Voted"}
                    </motion.button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Live Camera QR Scanner Modal */}
      {scannerOpen && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <div className="bg-white/95 backdrop-blur-2xl rounded-3xl p-6 sm:p-8 w-full max-w-md shadow-2xl border border-white/50 relative overflow-hidden flex flex-col items-center">
            {/* Holographic Glowing Effects */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-36 h-36 bg-gradient-to-br from-indigo-400 to-purple-500 rounded-full blur-3xl opacity-30 pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-36 h-36 bg-gradient-to-tr from-yellow-300 to-indigo-500 rounded-full blur-3xl opacity-20 pointer-events-none" />

            <div className="w-full flex justify-between items-center mb-6 relative z-10">
              <div>
                <h3 className="text-xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Scan Digital Pass
                </h3>
                <p className="text-gray-500 text-xs mt-0.5">Point camera at the voter's screen QR code</p>
              </div>
              <button
                onClick={stopScanner}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition flex items-center justify-center border border-slate-200/50"
              >
                ✕
              </button>
            </div>

            {/* Viewfinder block */}
            <div className="relative w-full aspect-square max-w-[280px] bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-inner flex items-center justify-center">
              <div id="reader" className="w-full h-full object-cover"></div>
              
              {/* Scan Overlay Guide Lines */}
              <div className="absolute inset-0 border-[3px] border-dashed border-indigo-400/50 m-4 rounded-xl pointer-events-none flex items-center justify-center">
                {/* Horizontal Sweeping Line */}
                <div className="w-full h-0.5 bg-cyan-400 shadow-[0_0_8px_#22d3ee] animate-sweep" />
              </div>
            </div>

            {scannerError && (
              <div className="mt-4 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2 text-center w-full">
                ⚠️ {scannerError}
              </div>
            )}

            <button
              onClick={stopScanner}
              className="mt-6 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-3 rounded-xl border border-slate-200 transition-all text-xs"
            >
              Cancel Scan
            </button>
          </div>
        </div>
      )}

      {/* OTP Modal */}
      {showOtpBox && (
        <div className="fixed top-0 left-0 w-full h-full bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-xl shadow-lg w-80 text-center">
            <h2 className="text-lg font-bold mb-4">Enter OTP</h2>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="border p-2 w-full mb-4 rounded focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono tracking-widest text-center text-lg"
              placeholder="••••••"
              maxLength={6}
            />
            <button
              onClick={handleVerifyOtp}
              className="bg-purple-600 text-white px-4 py-2 rounded w-full font-bold shadow-md hover:bg-purple-700 transition"
            >
              Verify OTP
            </button>
          </div>
        </div>
      )}

      {/* Scanned Voter Modal */}
      <AnimatePresence>
        {scannedVoter && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white/95 backdrop-blur-2xl rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl border border-white/50 z-10 overflow-hidden flex flex-col items-center"
            >
              {/* Background decorative glow based on status */}
              {scannedVoter.hasVoted ? (
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-gradient-to-br from-red-500 to-rose-600 rounded-full blur-3xl opacity-35 pointer-events-none" />
              ) : (
                <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 bg-gradient-to-br from-cyan-400 to-indigo-500 rounded-full blur-3xl opacity-30 pointer-events-none" />
              )}

              {/* Modal Header */}
              <div className="w-full flex justify-between items-center mb-6 relative z-10">
                <div>
                  <h3 className="text-2xl font-black bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    {scannedVoter.hasVoted ? "Security Verification Alert" : "Smart Pass Verified"}
                  </h3>
                  <p className="text-gray-500 text-xs mt-0.5">
                    {scannedVoter.hasVoted ? "Audit flag triggered on matching credentials" : "Voter credentials parsed successfully"}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setScannedVoter(null);
                    setScannedOtp("");
                    setScannedOtpError("");
                  }}
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition flex items-center justify-center border border-slate-200/50 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Digital Voter Pass Render */}
              <div className="w-full flex flex-col items-center relative z-10">
                {scannedVoter.hasVoted ? (
                  // RED CARD: DOUBLE VOTING BLOCKED
                  <div className="w-full bg-red-50/50 border border-red-200 rounded-3xl p-6 text-center space-y-4 shadow-lg">
                    <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mx-auto border-2 border-red-300 shadow-md">
                      <span className="text-red-600 text-4xl">🚨</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs uppercase tracking-widest text-red-500 font-extrabold block">Double-Voting Blocked</span>
                      <h4 className="text-2xl font-black text-slate-800">{scannedVoter.name}</h4>
                    </div>

                    <div className="bg-white/80 p-4 rounded-2xl border border-red-100 text-left space-y-2 text-sm shadow-inner">
                      <div className="flex justify-between"><span className="text-gray-400 font-bold uppercase text-[10px]">Voter ID</span> <span className="font-mono font-bold text-slate-700">{scannedVoter.voterId}</span></div>
                      <div className="flex justify-between"><span className="text-gray-400 font-bold uppercase text-[10px]">Assigned Station</span> <span className="font-bold text-slate-700">{scannedVoter.boothId || "Unassigned"}</span></div>
                      <div className="flex justify-between"><span className="text-gray-400 font-bold uppercase text-[10px]">Participation Status</span> <span className="font-bold text-red-600">BALLOT REGISTERED</span></div>
                    </div>

                    <p className="text-xs text-red-700 leading-relaxed font-semibold">
                      This voter has already checked in and recorded their vote. A second ballot registration attempt is security-blocked.
                    </p>

                    <button
                      onClick={() => setScannedVoter(null)}
                      className="w-full bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-bold py-3.5 rounded-xl shadow-lg transition-all cursor-pointer text-xs"
                    >
                      Acknowledge & Dismiss
                    </button>
                  </div>
                ) : (
                  // GREEN CARD: SUCCESS / APPROVAL
                  <div className="w-full space-y-5">
                    {/* Glassmorphic Smart pass detail */}
                    <div className="w-full bg-slate-50/50 border border-slate-200/50 rounded-3xl p-5 flex items-center justify-between shadow-md">
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden border border-slate-200/60 bg-indigo-50 flex items-center justify-center p-0.5 shadow-sm">
                          {scannedVoter.profilePic ? (
                            <img src={scannedVoter.profilePic} alt="Voter" className="w-full h-full object-cover rounded-xl" />
                          ) : (
                            <FiUser className="text-2xl text-indigo-400" />
                          )}
                        </div>
                        <div className="text-left">
                          <h4 className="text-lg font-black text-slate-800 tracking-wide">{scannedVoter.name}</h4>
                          <span className="text-xs font-mono font-bold text-indigo-600 flex items-center gap-1 mt-0.5">
                            <FiHash /> {scannedVoter.voterId}
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-gray-400 block uppercase font-bold tracking-wider">Booth Assign</span>
                        <span className="inline-block px-2.5 py-1 mt-1 rounded-full text-xs font-black bg-blue-50 text-blue-700 border border-blue-200 shadow-sm">
                          {scannedVoter.boothId || "Unassigned"}
                        </span>
                      </div>
                    </div>

                    {/* Verification input field block */}
                    <div className="bg-indigo-50/40 border border-indigo-100/50 rounded-3xl p-6 text-center space-y-4 shadow-sm">
                      <div className="flex justify-between items-center border-b border-indigo-100/30 pb-3">
                        <span className="text-xs text-indigo-800 font-bold uppercase tracking-wider">BALLOT SECURITY CHECK</span>
                        <span className="text-[10px] px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded font-black uppercase">OTP Transmitting</span>
                      </div>

                      {sendingScannedOtp ? (
                        <div className="flex flex-col items-center gap-2 py-4">
                          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                          <p className="text-xs text-gray-500 font-medium">Sending 2FA OTP security code to user email...</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <p className="text-xs text-slate-500 leading-relaxed text-left">
                            Security OTP sent to <strong>{scannedVoter.email}</strong>. Enter the 6-digit confirmation pin to verify identity and authorize balloting:
                          </p>

                          <div className="relative">
                            <input
                              type="text"
                              value={scannedOtp}
                              onChange={(e) => setScannedOtp(e.target.value)}
                              placeholder="Enter 6-digit OTP code"
                              maxLength={6}
                              className="w-full py-3.5 bg-white border border-slate-200 rounded-xl font-bold font-mono tracking-[0.4em] text-center text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all shadow-inner placeholder-slate-300"
                            />
                          </div>

                          {scannedOtpError && (
                            <p className="text-xs font-semibold text-red-600 text-left bg-red-50 p-2.5 rounded-lg border border-red-100">
                              ⚠️ {scannedOtpError}
                            </p>
                          )}

                          <div className="flex gap-3">
                            <button
                              onClick={handleResendScannedOtp}
                              className="flex-1 bg-white hover:bg-slate-50 text-slate-700 font-bold py-3.5 rounded-xl border border-slate-200 transition-all text-xs cursor-pointer shadow-sm"
                            >
                              ✉ Resend OTP
                            </button>
                            <button
                              onClick={handleVerifyScannedOtp}
                              disabled={!scannedOtp.trim()}
                              className="flex-[2] bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-extrabold py-3.5 rounded-xl shadow-lg hover:shadow-indigo-100 disabled:opacity-50 transition-all text-xs cursor-pointer"
                            >
                              Verify & Approve Ballot
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Custom keyframe animations & styling overrides */}
      <style>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        
        @keyframes sweep {
          0% { transform: translateY(-110px); }
          50% { transform: translateY(110px); }
          100% { transform: translateY(-110px); }
        }
        .animate-sweep {
          animation: sweep 3s infinite linear;
        }
        
        /* Hide html5-qrcode controls or custom titles if generated */
        #reader__header_message, #reader__status_span, #reader video {
          display: block !important;
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
        }
        #reader {
          border: none !important;
        }
      `}</style>
    </div>
  );
}

export default OfficerPanel;