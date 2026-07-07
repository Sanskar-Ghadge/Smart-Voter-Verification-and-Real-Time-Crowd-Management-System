import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FiUser, FiMail, FiHash, FiCheckCircle, FiXCircle, FiMapPin, FiLogOut, FiArrowLeft, FiHome, FiDownload, FiCreditCard } from "react-icons/fi";
import { QRCodeCanvas } from "qrcode.react";
import html2canvas from "html2canvas-pro";
import { useLanguage, LanguageSelector } from "../LanguageContext";
import { API_BASE_URL } from "../config";

function VoterProfile() {
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const { t } = useLanguage();
  
  // Resilient session retrieval with fallbacks and self-healing
  const getSessionValue = (key) => {
    const val = localStorage.getItem(key);
    if (!val || val === "null" || val === "undefined") return null;
    return val.replace(/['"]+/g, '').trim();
  };

  const email = getSessionValue("email");
  const token = getSessionValue("token");
  const voterId = getSessionValue("voterId");
  const name = getSessionValue("name");
  
  const hasSession = !!(email || voterId || token || name);

  const localBoothId = getSessionValue("boothId") || "";
  const localHasVoted = getSessionValue("hasVoted") === "true";
  const localProfilePic = getSessionValue("profilePic") || "";
  const localAdharCard = getSessionValue("adharCard") || "";

  console.log("VoterProfile Resilient Mount Diagnostics:", {
    email,
    token: token ? "PRESENT" : "ABSENT",
    voterId,
    name,
    hasSession
  });

  const [user, setUser] = useState(() => {
    if (!hasSession) return null;
    const nameFallback = name || (email ? email.split('@')[0] : "Voter");
    return {
      name: nameFallback ? (nameFallback.charAt(0).toUpperCase() + nameFallback.slice(1)) : "Voter",
      email: email || "PENDING",
      voterId: voterId || "PENDING",
      adharCard: localAdharCard,
      boothId: localBoothId,
      hasVoted: localHasVoted,
      profilePic: localProfilePic
    };
  });

  const [showAdhar, setShowAdhar] = useState(false);
  const [newAdhar, setNewAdhar] = useState("");

  const handleSaveAdhar = async () => {
    if (newAdhar.trim().length !== 12) {
      alert("Aadhaar card number must be exactly 12 digits ⚠️");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/user/${user.email}/adhar`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ adharCard: newAdhar.trim() })
      });

      const data = await res.json();

      if (res.ok) {
        setUser(data);
        localStorage.setItem("adharCard", data.adharCard || "");
        alert("Aadhaar Card updated successfully! ✅");
        setNewAdhar("");
      } else {
        alert(data.message || "Failed to update Aadhaar Card");
      }
    } catch (err) {
      console.error(err);
      alert("Server error. Failed to save Aadhaar.");
    }
  };

  const [loading, setLoading] = useState(!user); 
  const [uploading, setUploading] = useState(false);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("File size must be under 5MB");
      return;
    }

    setUploading(true);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = async () => {
      const base64data = reader.result;
      
      try {
        const res = await fetch(`${API_BASE_URL}/user/${user.email}/profile-pic`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ profilePic: base64data })
        });
        
        if (!res.ok) throw new Error("Failed to upload profile picture");
        
        const updatedUser = await res.json();
        setUser(updatedUser);
        localStorage.setItem("profilePic", updatedUser.profilePic || "");
        alert("Profile photo updated successfully!");
      } catch (err) {
        console.error(err);
        alert("Failed to update profile photo");
      } finally {
        setUploading(false);
      }
    };
  };

  useEffect(() => {
    if (!hasSession) {
      console.warn("VoterProfile: No active session found. Redirecting to /voter-login");
      navigate("/voter-login");
      return;
    }

    const identifier = email || voterId;
    if (!identifier) {
      console.warn("VoterProfile: Session exists but no identifier available. Proceeding with local fallback details.");
      setLoading(false);
      return;
    }

    console.log("VoterProfile: Fetching fresh voter details for:", identifier);
    fetch(`${API_BASE_URL}/user/${encodeURIComponent(identifier)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Voter not found");
        return res.json();
      })
      .then((data) => {
        console.log("VoterProfile: Sync successful:", data);
        setUser(data);
        setLoading(false);
        // Refresh and self-heal local storage cache safely
        if (data.email) localStorage.setItem("email", data.email);
        if (data.name) localStorage.setItem("name", data.name);
        if (data.voterId) localStorage.setItem("voterId", data.voterId);
        if (data.adharCard) localStorage.setItem("adharCard", data.adharCard);
        if (data.boothId) localStorage.setItem("boothId", data.boothId);
        localStorage.setItem("hasVoted", data.hasVoted ? "true" : "false");
        if (data.profilePic) localStorage.setItem("profilePic", data.profilePic);
      })
      .catch((err) => {
        console.warn("VoterProfile: Could not sync from server, using local fallback:", err);
        setLoading(false);
      });
  }, [email, voterId, token, hasSession, navigate]);

  const handleDownloadCard = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2, // 2x resolution
        useCORS: true,
        allowTaint: false,
        backgroundColor: null, // Transparent rounded corners
      });
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `Voter_Pass_${user.voterId || "Card"}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Error downloading card:", err);
      alert("Failed to download Voter Pass. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 font-medium text-lg">{t("loadingProfile")}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="bg-white/80 backdrop-blur-md p-8 rounded-2xl shadow-xl border border-red-100 text-center max-w-sm">
          <FiXCircle className="text-5xl text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">{t("profileNotFound")}</h2>
          <p className="text-gray-500 text-sm mb-6">{t("couldNotFetchDetails")}</p>
          <button
            onClick={() => {
              const savedLang = localStorage.getItem("appLanguage");
              localStorage.clear();
              if (savedLang) {
                localStorage.setItem("appLanguage", savedLang);
              }
              navigate("/voter-login");
            }}
            className="w-full bg-gradient-to-r from-red-500 to-pink-500 text-white py-2 rounded-xl font-semibold shadow-md hover:shadow-lg transition-all"
          >
            {t("backToLogin")}
          </button>
        </div>
      </div>
    );
  }

  // Determine booth styling based on database boothId
  const getBoothDetails = (boothId) => {
    switch (boothId) {
      case "Booth 1":
        return {
          label: "Booth 1",
          classes: "bg-blue-50 text-blue-700 border-blue-200",
        };
      case "Booth 2":
        return {
          label: "Booth 2",
          classes: "bg-purple-50 text-purple-700 border-purple-200",
        };
      case "Booth 3":
        return {
          label: "Booth 3",
          classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
        };
      default:
        return {
          label: "Not Allocated Yet",
          classes: "bg-slate-50 text-slate-500 border-slate-200",
        };
    }
  };

  const booth = getBoothDetails(user.boothId);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Dynamic background blur blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-35 animate-blob" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-35 animate-blob animation-delay-2000" />
      </div>

      <div className="max-w-5xl w-full relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch mt-8 mb-8">
        
        {/* Left Column: Traditional Profile Details */}
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="bg-white/85 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/50 flex flex-col justify-between"
        >
          <div>
            {/* Back to Home Navigation */}
            <div className="flex justify-between items-center mb-6">
              <button
                onClick={() => navigate("/home")}
                className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-800 transition bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-full font-bold cursor-pointer border border-indigo-100 shadow-sm"
              >
                <FiArrowLeft className="text-sm" /> {t("backToDashboard")}
              </button>
              <LanguageSelector />
            </div>

            {/* Header section with User Icon */}
            <div className="text-center mb-8">
              <div className="relative inline-block group cursor-pointer" onClick={() => document.getElementById("profile-upload").click()}>
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-indigo-100 mx-auto shadow-md relative bg-indigo-50 flex items-center justify-center transition-all group-hover:scale-105 group-hover:border-indigo-400">
                  {user.profilePic ? (
                    <img src={user.profilePic} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <FiUser className="text-5xl text-indigo-400" />
                  )}
                  
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold uppercase tracking-wider">
                    {uploading ? "..." : "Upload"}
                  </div>
                </div>
                <input
                  type="file"
                  id="profile-upload"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
                {user.hasVoted ? (
                  <div className="absolute bottom-0 right-2 bg-green-500 text-white rounded-full p-1.5 border-2 border-white shadow-md">
                    <FiCheckCircle className="text-xs" />
                  </div>
                ) : (
                  <div className="absolute bottom-0 right-2 bg-yellow-500 text-white rounded-full p-1.5 border-2 border-white shadow-md">
                    <FiXCircle className="text-xs" />
                  </div>
                )}
              </div>

              <h1 className="text-3xl font-extrabold text-gray-800 mt-4 tracking-tight">
                {t("voterCardHeader")}
              </h1>
              <p className="text-gray-500 text-sm mt-1">{t("smartEIDProfile")}</p>
            </div>

            {/* User Details Details Rows */}
            <div className="space-y-4">
              {/* Full Name */}
              <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <FiUser className="text-lg" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 block uppercase font-bold tracking-wider">{t("voterName")}</span>
                    <span className="font-semibold text-gray-700">{user.name}</span>
                  </div>
                </div>
              </div>

              {/* Email Address */}
              <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <FiMail className="text-lg" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 block uppercase font-bold tracking-wider">{t("emailAddress")}</span>
                    <span className="font-semibold text-gray-700 break-all">{user.email}</span>
                  </div>
                </div>
              </div>

              {/* Voter Card ID */}
              <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <FiHash className="text-lg" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 block uppercase font-bold tracking-wider">{t("voterId")}</span>
                    <span className="font-semibold text-gray-700">{user.voterId}</span>
                  </div>
                </div>
              </div>

              {/* Aadhaar Card Number */}
              {!user.adharCard ? (
                <div className="bg-amber-50/40 rounded-2xl p-4 border border-amber-200/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
                      <FiCreditCard className="text-lg" />
                    </div>
                    <div>
                      <span className="text-xs text-amber-600 block uppercase font-bold tracking-wider">Aadhaar Card Number</span>
                      <span className="font-semibold text-amber-700 text-xs">Not Provided (Please update below)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Enter 12-digit Aadhaar"
                      maxLength={12}
                      value={newAdhar}
                      onChange={(e) => setNewAdhar(e.target.value.replace(/\D/g, ""))}
                      className="border border-amber-200 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-transparent w-40 bg-white"
                    />
                    <button
                      onClick={handleSaveAdhar}
                      className="text-xs text-white bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 transition-all font-bold px-3 py-1.5 rounded-lg shadow-sm cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                      <FiCreditCard className="text-lg" />
                    </div>
                    <div>
                      <span className="text-xs text-gray-400 block uppercase font-bold tracking-wider">Aadhaar Card Number</span>
                      <span className="font-semibold text-gray-700 font-mono tracking-wider">
                        {showAdhar 
                          ? `${user.adharCard.slice(0, 4)} ${user.adharCard.slice(4, 8)} ${user.adharCard.slice(8)}`
                          : `•••• •••• ${user.adharCard.slice(-4)}`
                        }
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowAdhar(!showAdhar)}
                    className="text-xs text-indigo-600 hover:text-indigo-800 transition font-bold bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 shadow-sm cursor-pointer"
                  >
                    {showAdhar ? "Hide" : "Show"}
                  </button>
                </div>
              )}

              {/* Allocated Polling Booth */}
              <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <FiMapPin className="text-lg" />
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 block uppercase font-bold tracking-wider">{t("assignedPollingBooth")}</span>
                    <span className="font-semibold text-gray-700 block mt-0.5">{t("assignedStation")}</span>
                  </div>
                </div>
                <span className={`text-[12px] px-3 py-1.5 rounded-full font-bold border transition-all shadow-sm ${booth.classes}`}>
                  {booth.label === "Not Allocated Yet" ? t("notAllocatedYet") : booth.label}
                </span>
              </div>

              {/* Voting Status */}
              <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100/50 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                    {user.hasVoted ? <FiCheckCircle className="text-lg" /> : <FiXCircle className="text-lg" />}
                  </div>
                  <div>
                    <span className="text-xs text-gray-400 block uppercase font-bold tracking-wider">{t("voterStatus")}</span>
                    <span className="font-semibold text-gray-700">{t("participationRecord")}</span>
                  </div>
                </div>
                <span className={`text-[12px] px-3 py-1.5 rounded-full font-bold border transition-all shadow-sm ${
                  user.hasVoted 
                    ? "bg-green-50 text-green-700 border-green-200" 
                    : "bg-red-50 text-red-700 border-red-200"
                }`}>
                  {user.hasVoted ? `✔ ${t("voted")}` : `❌ ${t("notVoted")}`}
                </span>
              </div>
            </div>
          </div>

          {/* Voting message and Logout Button */}
          <div className="mt-8">
            <div className="text-center p-3 rounded-xl bg-indigo-50/50 border border-indigo-100/30 mb-5">
              {user.hasVoted ? (
                <p className="text-green-700 font-semibold text-sm">
                  🎉 {t("participationRecorded")}
                </p>
              ) : (
                <p className="text-amber-700 font-semibold text-sm">
                  ⏳ {t("physicalBoothReminder")}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => navigate("/home")}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-3.5 rounded-xl shadow-lg hover:shadow-indigo-200 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <FiHome /> {t("backToDashboard")}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  const savedLang = localStorage.getItem("appLanguage");
                  localStorage.clear();
                  if (savedLang) {
                    localStorage.setItem("appLanguage", savedLang);
                  }
                  navigate("/");
                }}
                className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-bold py-3 rounded-xl border border-red-200 transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <FiLogOut /> {t("logout")}
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Digital Wallet Smart Card */}
        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="bg-white/85 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/50 flex flex-col justify-between items-center text-center"
        >
          <div className="w-full flex flex-col items-center">
            <h2 className="text-2xl font-extrabold text-gray-800 tracking-tight">{t("digitalVoterPass")}</h2>
            <p className="text-gray-500 text-xs mt-1 mb-6">{t("generatedSmartCredentials")}</p>

            {/* Smart Pass Card Container */}
            <div 
              ref={cardRef}
              className="w-80 h-[480px] rounded-3xl p-6 relative flex flex-col justify-between overflow-hidden shadow-2xl text-white select-none border border-white/20"
              style={{
                background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)"
              }}
            >
              {/* Radial Glowing Decors inside the card */}
              <div className="absolute top-[-50px] right-[-50px] w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-[-50px] left-[-50px] w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

              {/* Card Header */}
              <div className="relative z-10 flex justify-between items-start">
                <div className="text-left">
                  <span className="text-[10px] tracking-[0.2em] font-extrabold text-cyan-400 block">{t("smartDemocracy")}</span>
                  <span className="text-sm font-black tracking-wider uppercase block mt-0.5">{t("voterPass")}</span>
                </div>
                <div className="px-2 py-0.5 rounded-full bg-cyan-400/10 border border-cyan-400/30 text-[8px] font-bold text-cyan-400 tracking-wider">
                  {t("indiaEPortal")}
                </div>
              </div>

              {/* Card Chip & User Details */}
              <div className="relative z-10 flex items-center justify-between mt-4">
                {/* Gold Hologram Microchip */}
                <div className="w-10 h-8 rounded bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 border border-amber-300 shadow-inner flex flex-col justify-between p-1">
                  <div className="flex justify-between h-0.5 border-b border-amber-500/40">
                    <div className="w-2 border-r border-amber-500/40"></div>
                    <div className="w-2"></div>
                  </div>
                  <div className="flex justify-between h-0.5 border-b border-amber-500/40">
                    <div className="w-2 border-r border-amber-500/40"></div>
                    <div className="w-2"></div>
                  </div>
                  <div className="flex justify-between h-0.5">
                    <div className="w-2 border-r border-amber-500/40"></div>
                    <div className="w-2"></div>
                  </div>
                </div>

                {/* Avatar Badge */}
                <div className="w-14 h-14 rounded-xl overflow-hidden border border-white/20 bg-slate-900/50 flex items-center justify-center p-0.5">
                  {user.profilePic ? (
                    <img src={user.profilePic} alt="Voter" className="w-full h-full object-cover rounded-lg" />
                  ) : (
                    <span className="text-lg font-bold text-cyan-300">{user.name.charAt(0)}</span>
                  )}
                </div>
              </div>

              {/* Voter ID & Name Details Block */}
              <div className="relative z-10 text-left space-y-1.5 mt-2">
                <div>
                  <span className="text-[9px] uppercase tracking-widest text-slate-400 block font-semibold">{t("voterName")}</span>
                  <span className="text-lg font-black tracking-wide text-white truncate block">{user.name}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[8px] uppercase tracking-widest text-slate-400 block font-semibold">{t("voterId")}</span>
                    <span className="text-xs font-bold font-mono tracking-wider text-cyan-300 block">{user.voterId}</span>
                  </div>
                  <div>
                    <span className="text-[8px] uppercase tracking-widest text-slate-400 block font-semibold">{t("assignedStation")}</span>
                    <span className="text-xs font-bold text-white block truncate">{user.boothId || "PENDING"}</span>
                  </div>
                </div>

                {user.adharCard && (
                  <div>
                    <span className="text-[8px] uppercase tracking-widest text-slate-400 block font-semibold">Aadhaar Card</span>
                    <span className="text-xs font-bold font-mono tracking-wider text-slate-300 block">
                      •••• •••• {user.adharCard.slice(-4)}
                    </span>
                  </div>
                )}
              </div>

              {/* QR Code Segment */}
              <div className="relative z-10 flex justify-center mt-3">
                <div className="bg-white p-2.5 rounded-2xl shadow-xl border border-white/20">
                  <QRCodeCanvas
                    value={JSON.stringify({ email: user.email, voterId: user.voterId })}
                    size={110}
                    level="H"
                    includeMargin={false}
                  />
                </div>
              </div>

              {/* Status / Verifier Band */}
              <div className="relative z-10 border-t border-slate-700/50 pt-2.5 flex items-center justify-between">
                <span className="text-[8px] text-slate-400 tracking-wider block text-left uppercase">
                  {t("securityStatus")}:<br />
                  <strong className={user.hasVoted ? "text-green-400" : "text-amber-400"}>
                    {user.hasVoted ? t("voteRegistered") : t("pendingVerification")}
                  </strong>
                </span>
                <span className={`px-2.5 py-1 rounded-full text-[8px] font-black border uppercase tracking-wider ${
                  user.hasVoted 
                    ? "bg-green-500/10 text-green-400 border-green-500/30" 
                    : "bg-cyan-500/10 text-cyan-400 border-cyan-500/30"
                }`}>
                  {user.hasVoted ? t("secured") : t("eligible")}
                </span>
              </div>
            </div>

            {/* Smart Card Download Controls */}
            <p className="text-xs text-gray-500 leading-relaxed max-w-[280px] mt-6">
              {t("showDigitalPass")}
            </p>
          </div>

          <div className="w-full mt-6">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleDownloadCard}
              disabled={downloading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold py-3.5 rounded-xl shadow-lg hover:shadow-indigo-200 transition-all flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              <FiDownload />
              {downloading ? t("renderingPass") : t("downloadVoterCardBtn")}
            </motion.button>
          </div>
        </motion.div>

      </div>

      {/* Custom keyframe animations */}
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
      `}</style>
    </div>
  );
}

export default VoterProfile;