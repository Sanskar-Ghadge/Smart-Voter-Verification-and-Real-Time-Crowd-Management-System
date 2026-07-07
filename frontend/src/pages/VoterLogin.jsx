import React, { useState } from "react";
import { motion } from "framer-motion";
import { FiMail, FiLock } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useLanguage, LanguageSelector } from "../LanguageContext";
import { API_BASE_URL } from "../config";

function VoterLogin() {
    const { t } = useLanguage();
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const handleLogin = async (e) => {
  e.preventDefault();

  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    alert(t("enterValidEmail"));
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email: trimmedEmail,
        password
      })
    });

    const data = await res.json();

    if (res.ok) {
      // Clean and set session, preserving language preference
      const savedLang = localStorage.getItem("appLanguage");
      localStorage.clear(); // Clear any stale user/officer session data
      if (savedLang) {
        localStorage.setItem("appLanguage", savedLang);
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("email", data.user.email.trim());
      localStorage.setItem("name", data.user.name || "");
      localStorage.setItem("voterId", data.user.voterId || "");
      if (data.user.adharCard) {
        localStorage.setItem("adharCard", data.user.adharCard);
      }
      localStorage.setItem("boothId", data.user.boothId || "");
      localStorage.setItem("hasVoted", data.user.hasVoted ? "true" : "false");
      localStorage.setItem("profilePic", data.user.profilePic || "");

      alert(t("loginSuccessful"));
      navigate("/home");
    } else {
      alert(data.message);
    }
  } catch (error) {
    alert(t("serverError"));
  }
};
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-white to-purple-100 relative overflow-hidden">
      {/* Floating Language Selector in Top Right */}
      <div className="absolute top-6 right-6 z-20">
        <LanguageSelector />
      </div>

      {/* Animated background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-20 -left-20 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob" />
        <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000" />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000" />
      </div>

      {/* Login Card with entrance animation */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="bg-white/80 backdrop-blur-xl p-8 rounded-2xl shadow-2xl w-96 border border-white/50 z-10"
      >
        <h2 className="text-3xl font-bold mb-2 text-center bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
          {t("voterLogin")}
        </h2>
        <p className="text-center text-gray-500 text-sm mb-6">
          {t("accessDashboard")}
        </p>

        <form className="space-y-5" onSubmit={handleLogin}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("emailAddress")}
            </label>
            <div className="relative">
              <FiMail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white/70"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t("password")}
            </label>
            <div className="relative">
              <FiLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="password"
                placeholder="••••••••"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white/70"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center text-gray-600">
              <input type="checkbox" className="rounded text-blue-600 focus:ring-blue-500 mr-2" />
              <span>{t("rememberMe")}</span>
            </label>
            <a href="#" className="text-blue-600 hover:text-blue-800 transition">
              {t("forgotPassword")}
            </a>
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-2.5 rounded-lg font-semibold shadow-lg hover:shadow-xl transition-all cursor-pointer"
          >
            {t("login")}
          </motion.button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-6">
          {t("secureLogin")}
        </p>
      </motion.div>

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
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
}

export default VoterLogin;