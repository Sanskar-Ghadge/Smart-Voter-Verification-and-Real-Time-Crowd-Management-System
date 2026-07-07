import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  FiVideo,
  FiVideoOff,
  FiRefreshCw,
  FiCpu,
  FiTrendingUp,
  FiArrowLeft,
  FiUsers,
  FiClock,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useLanguage, LanguageSelector } from "../LanguageContext";

function Crowd() {
  const { t } = useLanguage();
  const [streamError, setStreamError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [livePeopleCount, setLivePeopleCount] = useState(0);
  const [liveCrowdPercentage, setLiveCrowdPercentage] = useState(0);
  const [simulatedCrowd, setSimulatedCrowd] = useState({
    boothA: 45,
    boothB: 62,
    boothC: 28,
    boothD: 80,
  });

  const navigate = useNavigate();

  // Poll real-time YOLO telemetry from Flask server
  useEffect(() => {
    let active = true;
    const fetchCrowdData = () => {
      fetch("http://127.0.0.1:5001/crowd")
        .then((res) => {
          if (!res.ok) throw new Error("Offline");
          return res.json();
        })
        .then((data) => {
          if (active) {
            setLivePeopleCount(data.count ?? 0);
            setLiveCrowdPercentage(data.crowd ?? 0);
            setStreamError(false); // Self-heals stream error state when back online
          }
        })
        .catch((err) => {
          console.warn("YOLO crowd endpoint offline, using simulated telemetry:", err);
        });
    };

    fetchCrowdData();
    const interval = setInterval(fetchCrowdData, 1500);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [retryKey]);

  // Simulate active variations in backup crowd data
  useEffect(() => {
    const interval = setInterval(() => {
      setSimulatedCrowd((prev) => ({
        boothA: Math.max(15, Math.min(95, prev.boothA + Math.floor(Math.random() * 9 - 4))),
        boothB: Math.max(15, Math.min(95, prev.boothB + Math.floor(Math.random() * 9 - 4))),
        boothC: Math.max(15, Math.min(95, prev.boothC + Math.floor(Math.random() * 9 - 4))),
        boothD: Math.max(15, Math.min(95, prev.boothD + Math.floor(Math.random() * 9 - 4))),
      }));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handleRetry = () => {
    setStreamError(false);
    setRetryKey((prev) => prev + 1);
  };

  const getCapacityColor = (val) => {
    if (val < 40) return "bg-green-500";
    if (val < 75) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getCapacityText = (val) => {
    if (val < 40) return t("lowCrowd");
    if (val < 75) return t("modCrowd");
    return t("highCrowd");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 font-sans relative overflow-x-hidden p-6">
      {/* Dynamic Background Gradients */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-10" />
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-10" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Header Bar */}
        <header className="flex justify-between items-center mb-10">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => navigate("/")}
              className="p-2 bg-white rounded-xl shadow-sm border border-gray-200 hover:bg-gray-50 transition transform hover:scale-105 mr-2"
            >
              <FiArrowLeft className="text-gray-600 text-lg" />
            </button>
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">S</span>
            </div>
            <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {t("smartVote")}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="px-3.5 py-1.5 bg-blue-50 text-blue-700 text-xs font-semibold uppercase tracking-wider rounded-full border border-blue-100 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              {t("voterAnalyticsPanel")}
            </span>
            <LanguageSelector />
          </div>
        </header>

        {/* Hero title block */}
        <div className="mb-10 text-center max-w-2xl mx-auto">
          <h1 className="text-4xl font-extrabold text-gray-800 tracking-tight mb-3">
            {t("liveCrowdDetection")}
          </h1>
          <p className="text-gray-500">
            {t("liveCrowdSub")}
          </p>
        </div>

        {/* Dynamic Live Crowd Alert Banner */}
        {!streamError && livePeopleCount > 2 && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="mb-8 p-4 md:p-5 bg-gradient-to-r from-red-500/10 via-amber-500/10 to-red-500/10 border-2 border-red-500/30 backdrop-blur-xl rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden"
          >
            {/* Ambient glowing effect */}
            <div className="absolute inset-0 bg-red-500/5 animate-pulse pointer-events-none" />
            
            <div className="flex items-center gap-4 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-red-500/20 border border-red-500/30 flex items-center justify-center text-red-500 shrink-0 shadow-inner animate-bounce">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={2.5}
                  stroke="currentColor"
                  className="w-6 h-6"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
                  />
                </svg>
              </div>
              <div className="text-center md:text-left">
                <h4 className="text-base font-extrabold text-red-700 tracking-tight flex items-center gap-2 justify-center md:justify-start">
                  <span>{t("highCrowd") || "High Density Warning"}</span>
                  <span className="px-2 py-0.5 bg-red-600 text-white text-[10px] font-black uppercase rounded-full animate-pulse">
                    LIMIT EXCEEDED
                  </span>
                </h4>
                <p className="text-xs text-red-600/90 font-medium leading-relaxed mt-1">
                  {t("crowdLimitAlert") || "High Congestion Alert: Crowd exceeds safe limit of 2 people. Consider waiting or choosing another booth."}
                </p>
              </div>
            </div>
            
            <div className="relative z-10 shrink-0 flex items-center gap-2.5">
              <span className="text-xs font-black text-red-700 bg-red-50 border border-red-200/50 px-3 py-1.5 rounded-xl uppercase tracking-wider shadow-sm">
                Live: {livePeopleCount} / 2
              </span>
            </div>
          </motion.div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Stream Section - spans 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            <div className="relative aspect-video w-full bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col items-center justify-center text-center">
              {!streamError ? (
                <>
                  <img
                    key={retryKey}
                    src="http://127.0.0.1:5001/video"
                    onError={() => setStreamError(true)}
                    className="w-full h-full object-cover"
                    alt="YOLO Live Crowd Detection Stream"
                  />
                  {/* Floating live count badge overlay */}
                  <div className={`absolute top-4 left-4 bg-slate-900/80 backdrop-blur-md border px-3.5 py-1.5 rounded-2xl flex items-center gap-2 shadow-lg z-20 transition-all duration-300 ${livePeopleCount > 2 ? 'border-red-500/40 text-red-400' : 'border-white/10'}`}>
                    <span className={`w-2.5 h-2.5 rounded-full animate-pulse ${livePeopleCount > 2 ? 'bg-red-500' : 'bg-green-500'}`} />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      {t("peopleInFrame") || "People in Frame"}:
                    </span>
                    <span className={`text-sm font-extrabold ${livePeopleCount > 2 ? 'text-red-400' : 'text-green-400'}`}>
                      {livePeopleCount}
                    </span>
                  </div>
                  {/* Floating crowd limit alert overlay */}
                  {livePeopleCount > 2 && (
                    <div className="absolute top-4 right-4 bg-red-600/90 text-white backdrop-blur-md px-3.5 py-1.5 rounded-2xl flex items-center gap-1.5 shadow-lg z-20 font-black text-xs uppercase tracking-wider animate-pulse border border-red-500/20">
                      ⚠️ LIMIT EXCEEDED
                    </div>
                  )}
                </>
              ) : (
                <div className="p-8 flex flex-col items-center max-w-md text-white">
                  <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center text-red-400 mb-4 border border-red-500/20 animate-pulse">
                    <FiVideoOff className="text-3xl" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">{t("cameraFeedOffline")}</h3>
                  <p className="text-slate-400 text-sm mb-6 leading-relaxed">
                    The YOLO crowd detection server at <code className="bg-slate-900 text-red-400 px-2 py-0.5 rounded text-xs font-mono font-bold">127.0.0.1:5001</code> could not be connected.
                  </p>

                  <div className="bg-slate-900 p-4 rounded-2xl text-left border border-slate-800 w-full mb-6">
                    <span className="text-xs uppercase tracking-wider font-semibold text-slate-500 block mb-1">{t("toStartStream")}</span>
                    <code className="text-xs text-green-400 block font-mono leading-5">
                      cd Yolo_model<br />
                      python app.py
                    </code>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={handleRetry}
                      className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl text-sm font-semibold hover:shadow-lg transition-all flex items-center gap-2 transform hover:scale-105 active:scale-95"
                    >
                      <FiRefreshCw /> {t("retryConnection")}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Simulated Live Analytics Overview */}
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/50">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <FiCpu className="text-indigo-600" />
                {t("liveCameraAnalysis")}
              </h3>
              <p className="text-sm text-gray-500 leading-relaxed mb-4">
                {t("cameraAnalysisSub")}
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-blue-50/50 border border-blue-100/50 p-4 rounded-2xl">
                  <span className="text-xs text-blue-500 block font-bold tracking-wider uppercase mb-1">{t("modelAccuracy")}</span>
                  <span className="text-2xl font-bold text-blue-700">98.4%</span>
                </div>
                <div className="bg-purple-50/50 border border-purple-100/50 p-4 rounded-2xl">
                  <span className="text-xs text-purple-500 block font-bold tracking-wider uppercase mb-1">{t("turnoutSpeed")}</span>
                  <span className="text-2xl font-bold text-purple-700">14 v/min</span>
                </div>
                <div className="bg-green-50/50 border border-green-100/50 p-4 rounded-2xl">
                  <span className="text-xs text-green-500 block font-bold tracking-wider uppercase mb-1">{t("privacyFilter")}</span>
                  <span className="text-2xl font-bold text-green-700">{t("active")}</span>
                </div>
                <div className="bg-emerald-50/50 border border-emerald-100/50 p-4 rounded-2xl">
                  <span className="text-xs text-emerald-500 block font-bold tracking-wider uppercase mb-1">{t("peopleInFrame") || "People in Frame"}</span>
                  <span className="text-2xl font-bold text-emerald-700">{streamError ? "0" : livePeopleCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Density metrics */}
          <div className="space-y-6">
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/50">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <FiUsers className="text-blue-600" />
                {t("constituencyDensity")}
              </h3>
              <div className="space-y-4">
                {[
                  { name: `${t("boothWiseCrowd").split("-")[0]} 1 (Room A)`, key: "boothA", isLive: true },
                  { name: `${t("boothWiseCrowd").split("-")[0]} 2 (Room B)`, key: "boothB" },
                  { name: `${t("boothWiseCrowd").split("-")[0]} 3 (Room C)`, key: "boothC" },
                  { name: `${t("boothWiseCrowd").split("-")[0]} 4 (Outdoor Canopy)`, key: "boothD" },
                ].map((booth, idx) => {
                  const val = (booth.isLive && !streamError) ? liveCrowdPercentage : simulatedCrowd[booth.key];
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-sm font-medium">
                        <span className="text-gray-700 flex items-center gap-1.5">
                          {booth.name}
                          {booth.isLive && !streamError && (
                            <span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold uppercase rounded flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                              {t("live") || "Live"}
                            </span>
                          )}
                        </span>
                        <span className="text-gray-900 font-bold">{val}%</span>
                      </div>
                      <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${getCapacityColor(val)} transition-all duration-1000`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-400 block">
                        {getCapacityText(val)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/50">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                <FiClock className="text-purple-600" />
                {t("crowdAvoidance")}
              </h3>
              <div className="space-y-3 text-sm text-gray-600 leading-relaxed">
                <p>
                  {t("crowdAvoidanceSub")}
                </p>
                <div className="p-3 bg-green-50 text-green-800 border border-green-100 rounded-xl flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-500 shrink-0" />
                  <strong>{t("idealLunch")}</strong> {t("idealLunchDesc")}
                </div>
                <div className="p-3 bg-red-50 text-red-800 border border-red-100 rounded-xl flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
                  <strong>{t("peakAvoid")}</strong> {t("peakAvoidDesc")}
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
              <div className="relative z-10 space-y-3">
                <h4 className="font-bold text-lg flex items-center gap-2">
                  <FiTrendingUp /> {t("realTimeSync")}
                </h4>
                <p className="text-xs text-blue-100 leading-relaxed">
                  {t("realTimeSyncDesc")}
                </p>
              </div>
              <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-2 translate-y-2 pointer-events-none">
                <FiCpu className="text-9xl" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Crowd;