import React, { useEffect, useState } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import {
  FaShieldAlt,
  FaUsers,
  FaChartLine,
  FaMapMarkerAlt,
  FaCheckCircle,
  FaHourglassHalf,
  FaBirthdayCake,
  FaGavel,
  FaRegClock,
} from 'react-icons/fa';
import { HiOutlineIdentification } from 'react-icons/hi';
import { BsPeople, BsGraphUp } from 'react-icons/bs';
import { MdOutlineRealEstateAgent } from 'react-icons/md';
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";  // <-- STEP 1
import { FiSearch, FiX, FiUser, FiHash, FiMapPin, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import { useLanguage, LanguageSelector } from "../LanguageContext";
import { API_BASE_URL } from "../config";


// Animated section wrapper
const AnimatedSection = ({ children, delay = 0, direction = 'up' }) => {
  const controls = useAnimation();
  const [ref, inView] = useInView({ threshold: 0.2, triggerOnce: true });

  useEffect(() => {
    if (inView) {
      controls.start('visible');
    }
  }, [controls, inView]);

  const variants = {
    hidden: {
      opacity: 0,
      y: direction === 'up' ? 40 : direction === 'down' ? -40 : 0,
      x: direction === 'left' ? 40 : direction === 'right' ? -40 : 0,
    },
    visible: {
      opacity: 1,
      y: 0,
      x: 0,
      transition: { duration: 0.6, delay, ease: 'easeOut' },
    },
  };

  return (
    <motion.div ref={ref} initial="hidden" animate={controls} variants={variants}>
      {children}
    </motion.div>
  );
};

// Floating background elements
const FloatingShapes = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none">
    <div className="absolute top-20 left-10 w-64 h-64 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob" />
    <div className="absolute top-40 right-10 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000" />
    <div className="absolute bottom-20 left-20 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000" />
  </div>
);

function Home() {
  // Live crowd indicator simulation
  const [crowdDensity, setCrowdDensity] = useState(42);
  useEffect(() => {
    const interval = setInterval(() => {
      setCrowdDensity(Math.floor(Math.random() * 40 + 30)); // 30-70%
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const navigate = useNavigate();  // <-- STEP 2
  const { t } = useLanguage();

  const [voterData, setVoterData] = useState(null);

  // Synchronous session check directly from localStorage for immediate, non-blocking UI links
  const getSessionValueRaw = (key) => {
    const val = localStorage.getItem(key);
    if (!val || val === "null" || val === "undefined") return null;
    return val.replace(/['"]+/g, '').trim();
  };
  const hasSession = !!(getSessionValueRaw("email") || getSessionValueRaw("voterId") || getSessionValueRaw("token") || getSessionValueRaw("name"));

  useEffect(() => {
    const getSessionValue = (key) => {
      const val = localStorage.getItem(key);
      if (!val || val === "null" || val === "undefined") return null;
      return val.replace(/['"]+/g, '').trim();
    };

    const email = getSessionValue("email");
    const voterId = getSessionValue("voterId");
    const identifier = email || voterId;
    console.log("Home Mount: Sanitized email/voterId session =", identifier);
    
    if (identifier) {
      // Set an elegant fallback immediately so the profile badge loads instantly
      const nameFallback = getSessionValue("name") || (email ? email.split('@')[0] : "Voter");
      const capitalizedName = nameFallback.charAt(0).toUpperCase() + nameFallback.slice(1);
      setVoterData({ name: capitalizedName, email: email || "", voterId: voterId || "" });

      console.log("Home Mount: Fetching voter profile details from backend for:", identifier);
      fetch(`${API_BASE_URL}/user/${encodeURIComponent(identifier)}`)
        .then((res) => {
          if (!res.ok) throw new Error("Voter not found");
          return res.json();
        })
        .then((data) => {
          console.log("Home Mount: Voter profile fetched successfully:", data);
          setVoterData(data);
          // Self-heal local storage safely
          if (data.email) localStorage.setItem("email", data.email);
          if (data.name) localStorage.setItem("name", data.name);
          if (data.voterId) localStorage.setItem("voterId", data.voterId);
          if (data.boothId) localStorage.setItem("boothId", data.boothId);
          localStorage.setItem("hasVoted", data.hasVoted ? "true" : "false");
          if (data.profilePic) localStorage.setItem("profilePic", data.profilePic);
        })
        .catch((err) => {
          console.error("Home Mount: Failed to fetch voter profile:", err);
        });
    } else {
      console.log("Home Mount: No valid voter session found.");
      setVoterData(null);
    }
  }, []);


  const [boothStats, setBoothStats] = useState({
    "Booth 1": { count: 0, percentage: 0 },
    "Booth 2": { count: 0, percentage: 0 },
    "Booth 3": { count: 0, percentage: 0 }
  });

  useEffect(() => {
    fetch(`${API_BASE_URL}/users`)
      .then((res) => res.json())
      .then((users) => {
        if (!Array.isArray(users) || users.length === 0) {
          // Fallback if empty database
          setBoothStats({
            "Booth 1": { count: 35, percentage: 35 },
            "Booth 2": { count: 35, percentage: 35 },
            "Booth 3": { count: 30, percentage: 30 }
          });
          return;
        }
        
        const counts = {
          "Booth 1": 0,
          "Booth 2": 0,
          "Booth 3": 0
        };
        
        let hasAllocated = false;
        users.forEach((user) => {
          if (user.boothId && counts[user.boothId] !== undefined) {
            counts[user.boothId]++;
            hasAllocated = true;
          }
        });
        
        if (!hasAllocated) {
          // Fallback if no allocations distributed yet in officer panel
          setBoothStats({
            "Booth 1": { count: 35, percentage: 35 },
            "Booth 2": { count: 35, percentage: 35 },
            "Booth 3": { count: 30, percentage: 30 }
          });
          return;
        }
        
        const total = Object.values(counts).reduce((a, b) => a + b, 0);
        const stats = {};
        Object.keys(counts).forEach((booth) => {
          stats[booth] = {
            count: counts[booth],
            percentage: total > 0 ? Math.round((counts[booth] / total) * 100) : 0
          };
        });
        
        setBoothStats(stats);
      })
      .catch((err) => {
        console.error("Failed to fetch booth stats, using dynamic fallback:", err);
        // Premium fallback if connection to backend is refused or offline
        setBoothStats({
          "Booth 1": { count: 35, percentage: 35 },
          "Booth 2": { count: 35, percentage: 35 },
          "Booth 3": { count: 30, percentage: 30 }
        });
      });
  }, []);

  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");
  const [searching, setSearching] = useState(false);

  const handleSearchBooth = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setSearchError("");
    setSearchResult(null);

    try {
      const res = await fetch(`${API_BASE_URL}/user/${encodeURIComponent(searchQuery.trim())}`);
      if (!res.ok) {
        throw new Error("Voter profile not found");
      }
      const data = await res.json();
      setSearchResult(data);
    } catch (err) {
      setSearchError(t("noVoterRecord"));
    } finally {
      setSearching(false);
    }
  };

  const handleFindMyBoothClick = () => {
    if (voterData) {
      setSearchResult(voterData);
      setSearchQuery(voterData.email || voterData.voterId || "");
    }
    setIsSearchModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 font-sans relative overflow-x-hidden">
      <FloatingShapes />

      {/* Navigation */}
      <nav className="relative z-10 bg-white/70 backdrop-blur-md shadow-sm border-b border-gray-200/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">S</span>
              </div>
              <span className="font-bold text-xl bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {t("smartVote")}
              </span>
            </div>
            <div className="hidden md:flex space-x-8 font-medium text-gray-700 items-center">
              <a href="#features" className="hover:text-blue-600 transition">{t("features")}</a>
              <a href="#how-it-works" className="hover:text-blue-600 transition">{t("howItWorks")}</a>
              <a href="#rules" className="hover:text-blue-600 transition">{t("votingRules")}</a>
              <a href="#analytics" className="hover:text-blue-600 transition">{t("analytics")}</a>
              {hasSession && (
                <Link to="/voter-profile" className="hover:text-blue-600 transition flex items-center gap-1.5 text-indigo-600 font-bold border-l pl-4 border-gray-200">
                  <FiUser className="text-base" /> {t("profile")}
                </Link>
              )}
            </div>
            <div className="flex items-center space-x-4">
              <LanguageSelector />
              <button
                onClick={() => navigate("/officer-login")}
                className="px-4 py-2 text-sm font-semibold text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition cursor-pointer"
              >
                {t("boothOfficer")}
              </button>
              
              <div className="relative">
                <Link
                  to={hasSession ? "/voter-profile" : "/voter-login"}
                  className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 p-[2px] shadow-md hover:shadow-lg transform hover:scale-105 transition flex items-center justify-center focus:outline-none cursor-pointer"
                  title={hasSession ? `${t("secured")} as ${voterData?.name || "Voter"}` : t("voterPortal")}
                >
                  <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden">
                    {voterData && voterData.profilePic ? (
                      <img src={voterData.profilePic} alt="Voter Avatar" className="w-full h-full object-cover" />
                    ) : voterData ? (
                      <div className="w-full h-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-sm">
                        {voterData.name.charAt(0).toUpperCase()}
                      </div>
                    ) : (
                      <FiUser className="text-gray-500 text-lg" />
                    )}
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 lg:pt-28 lg:pb-20">
        {/* Full-width Website Title */}
        <AnimatedSection delay={0.2}>
          <div className="text-center max-w-4xl mx-auto mb-12 space-y-6">
            <div className="inline-block px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
              {t("empoweringDemocracy")}
            </div>
            <h1 className="text-5xl lg:text-7xl font-extrabold leading-tight tracking-tight">
              <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {t("smartVoterTitle")}
              </span>{" "}
              {t("verificationAndCrowdTitle")}
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {t("heroDesc")}
            </p>
          </div>
        </AnimatedSection>

        {/* Buttons and Status Card Split */}
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <AnimatedSection delay={0.3}>
            <div className="space-y-6 flex flex-col items-center lg:items-start text-center lg:text-left">
              <div className="flex flex-wrap gap-4 justify-center lg:justify-start w-full">
                <button
                  onClick={handleFindMyBoothClick}
                  className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition flex items-center justify-center gap-2"
                >
                  <FaShieldAlt />{" "}
                  {voterData
                    ? `${t("yourBooth")}: ${voterData.boothId || t("notAllocatedYet")}`
                    : t("findMyBooth")}
                </button>
                {/* STEP 4: Replace button with onClick navigation */}
                <button
                  onClick={() => navigate("/crowd")}
                  className="px-8 py-4 bg-white border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition flex items-center justify-center gap-2"
                >
                  <BsPeople /> {t("liveCrowdMap")}
                </button>
              </div>
              <div className="flex items-center justify-center lg:justify-start gap-6 pt-4 text-sm text-gray-500 w-full">
                <span className="flex items-center gap-1"><FaCheckCircle className="text-green-500" /> {t("secure")}</span>
                <span className="flex items-center gap-1"><FaRegClock className="text-blue-500" /> {t("realTime")}</span>
                <span className="flex items-center gap-1"><FaUsers className="text-purple-500" /> {t("votersCount")}</span>
              </div>
            </div>
          </AnimatedSection>
          <AnimatedSection delay={0.4} direction="right">
            <div className="relative max-w-md mx-auto w-full">
              <div className="bg-white/80 backdrop-blur-xl rounded-2xl shadow-2xl p-6 border border-white/50">
                <div className="grid grid-cols-1 gap-4">
                  <div className="bg-purple-50 p-4 rounded-xl">
                    <BsPeople className="text-purple-600 text-2xl mb-2" />
                    <div className="text-sm font-medium text-gray-500">{t("currentCrowd")}</div>
                    <div className="font-bold">
                      <span className="text-2xl">{crowdDensity}%</span>
                      <span className="text-sm text-gray-500 ml-1">{t("capacity")}</span>
                    </div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-xl">
                    <HiOutlineIdentification className="text-green-600 text-2xl mb-2" />
                    <div className="text-sm font-medium text-gray-500">{t("voterStatus")}</div>
                    <div className="font-bold text-lg">{t("eligibleNotVoted")}</div>
                    <div className="w-full bg-gray-200 h-2 rounded-full mt-2">
                      <div className="bg-green-500 h-2 rounded-full" style={{ width: '60%' }} />
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-4">
                  <span className="text-sm text-gray-500">{t("lastUpdated")}</span>
                  <span className="text-blue-600 text-sm font-semibold">🔴 {t("live")}</span>
                </div>
              </div>
              {/* decorative element */}
              <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-purple-200 rounded-full -z-10 blur-2xl opacity-60" />
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <AnimatedSection>
          <h2 className="text-4xl font-bold text-center mb-4">{t("intelFeatures")}</h2>
          <p className="text-center text-gray-600 max-w-2xl mx-auto mb-12">
            {t("featuresSub")}
          </p>
        </AnimatedSection>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            { icon: <FaShieldAlt className="text-blue-600 text-3xl" />, title: t('feature1Title'), desc: t('feature1Desc') },
            { icon: <FaMapMarkerAlt className="text-purple-600 text-3xl" />, title: t('feature2Title'), desc: t('feature2Desc') },
            { icon: <BsPeople className="text-green-600 text-3xl" />, title: t('feature3Title'), desc: t('feature3Desc') },
            { icon: <FaChartLine className="text-red-600 text-3xl" />, title: t('feature4Title'), desc: t('feature4Desc') },
            { icon: <MdOutlineRealEstateAgent className="text-yellow-600 text-3xl" />, title: t('feature5Title'), desc: t('feature5Desc') },
            { icon: <FaHourglassHalf className="text-indigo-600 text-3xl" />, title: t('feature6Title'), desc: t('feature6Desc') },
          ].map((feature, i) => (
            <AnimatedSection key={i} delay={0.1 * i}>
              <motion.div
                whileHover={{ y: -8 }}
                className="bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-xl border border-white/50 h-full hover:shadow-2xl transition-all"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl flex items-center justify-center mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.desc}</p>
              </motion.div>
            </AnimatedSection>
          ))}
        </div>
      </section>

      {/* Voting Rules & 18+ Section */}
      <section id="rules" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl p-8 lg:p-12 text-white shadow-2xl overflow-hidden">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <AnimatedSection>
              <div className="space-y-6">
                <div className="inline-flex items-center bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm">
                  <FaGavel className="mr-2" /> {t("votingRules")}
                </div>
                <h2 className="text-4xl font-bold">{t("eligibilityTitle")}</h2>
                <p className="text-blue-100 text-lg">
                  {t("eligibilitySub")}
                </p>
                <ul className="space-y-4">
                  <li className="flex items-start gap-3">
                    <FaBirthdayCake className="text-yellow-300 text-xl mt-1 flex-shrink-0" />
                    <div>
                      <strong className="text-xl">{t("eligibilityRule1")}</strong>
                      <p className="text-blue-100">{t("eligibilityRule1Desc")}</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <HiOutlineIdentification className="text-yellow-300 text-xl mt-1 flex-shrink-0" />
                    <div>
                      <strong className="text-xl">{t("eligibilityRule2")}</strong>
                      <p className="text-blue-100">{t("eligibilityRule2Desc")}</p>
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <FaMapMarkerAlt className="text-yellow-300 text-xl mt-1 flex-shrink-0" />
                    <div>
                      <strong className="text-xl">{t("eligibilityRule3")}</strong>
                      <p className="text-blue-100">{t("eligibilityRule3Desc")}</p>
                    </div>
                  </li>
                </ul>
              </div>
            </AnimatedSection>
            <AnimatedSection delay={0.3}>
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 border border-white/20">
                <h3 className="text-2xl font-bold mb-4">{t("eligibilityCheck")}</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span>{t("age18Above")}</span>
                    <span className="bg-green-400 text-gray-900 px-3 py-1 rounded-full text-sm font-bold">{t("yes")}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t("registeredVoter")}</span>
                    <span className="bg-green-400 text-gray-900 px-3 py-1 rounded-full text-sm font-bold">{t("yes")}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>{t("validIdPresent")}</span>
                    <span className="bg-yellow-400 text-gray-900 px-3 py-1 rounded-full text-sm font-bold">{t("check")}</span>
                  </div>
                  <div className="pt-4">
                    <button className="w-full bg-white text-blue-600 py-3 rounded-lg font-bold hover:bg-blue-50 transition">
                      {t("verifyMyStatus")}
                    </button>
                  </div>
                </div>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <AnimatedSection>
          <h2 className="text-4xl font-bold text-center mb-4">{t("simpleProcess")}</h2>
          <p className="text-center text-gray-600 max-w-2xl mx-auto mb-16">
            {t("processSub")}
          </p>
        </AnimatedSection>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { step: '1', title: t('step1Title'), desc: t('step1Desc'), icon: <FaMapMarkerAlt /> },
            { step: '2', title: t('step2Title'), desc: t('step2Desc'), icon: <HiOutlineIdentification /> },
            { step: '3', title: t('step3Title'), desc: t('step3Desc'), icon: <FaCheckCircle /> },
          ].map((item, i) => (
            <AnimatedSection key={i} delay={0.2 * i}>
              <div className="relative text-center p-6">
                <div className="w-20 h-20 mx-auto bg-gradient-to-r from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-white text-3xl font-bold mb-6 shadow-lg">
                  {item.step}
                </div>
                <div className="text-4xl text-blue-600 mb-4 flex justify-center">{item.icon}</div>
                <h3 className="text-2xl font-bold mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.desc}</p>
                {i < 2 && (
                  <div className="hidden md:block absolute top-1/3 left-full w-full h-0.5 bg-gradient-to-r from-blue-200 to-purple-200 transform -translate-y-1/2 -translate-x-8" />
                )}
              </div>
            </AnimatedSection>
          ))}
        </div>
      </section>

      {/* Live Analytics Preview */}
      <section id="analytics" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="bg-white/80 backdrop-blur-md rounded-3xl shadow-xl p-8 lg:p-12 border border-gray-200">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <AnimatedSection>
              <div className="space-y-4">
                <div className="inline-flex items-center bg-blue-100 text-blue-700 px-4 py-2 rounded-full">
                  <BsGraphUp className="mr-2" /> {t("nonSensitiveAnalytics")}
                </div>
                <h2 className="text-4xl font-bold">{t("realTimeTurnout")}</h2>
                <p className="text-gray-600">
                  {t("turnoutSub")}
                </p>
                <div className="grid grid-cols-2 gap-4 pt-4">
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <div className="text-gray-500">{t("currentTurnout")}</div>
                    <div className="text-3xl font-bold text-blue-600">38%</div>
                    <div className="text-sm text-gray-500">{t("yesterdayComparison")}</div>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl">
                    <div className="text-gray-500">{t("peakTime")}</div>
                    <div className="text-3xl font-bold text-purple-600">10 AM - 12 PM</div>
                  </div>
                </div>
              </div>
            </AnimatedSection>
            <AnimatedSection delay={0.3}>
              <div className="bg-gray-100 p-6 rounded-xl">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-semibold">{t("boothWiseCrowd")}</span>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">{t("live")}</span>
                </div>
                {Object.keys(boothStats).map((boothName, i) => {
                  const { count, percentage } = boothStats[boothName];
                  return (
                    <div key={boothName} className="mb-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium text-gray-700">{boothName}</span>
                        <span className="font-bold text-gray-900">{percentage}% <span className="text-xs font-normal text-gray-500">({count} {t("voters")})</span></span>
                      </div>
                      <div className="w-full bg-gray-200 h-2 rounded-full">
                        <div
                          className={`h-2 rounded-full bg-gradient-to-r ${
                            boothName === "Booth 1" ? "from-blue-500 to-cyan-500" :
                            boothName === "Booth 2" ? "from-purple-500 to-indigo-500" :
                            "from-emerald-500 to-teal-500"
                          }`}
                          style={{ width: `${percentage || 1}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-gray-500 mt-4">*{t("dynamicDisclaimer").replace(/^\*/, "")}</p>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-gradient-to-r from-blue-800 to-purple-800 rounded-3xl p-12 text-center text-white shadow-2xl">
          <h2 className="text-3xl lg:text-4xl font-bold mb-4">{t("readySmarterElection")}</h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            {t("readySub")}
          </p>
          <button
            onClick={() => {
              navigate(hasSession ? "/voter-profile" : "/voter-login");
            }}
            className="px-8 py-4 bg-white text-blue-800 rounded-lg font-bold text-lg hover:bg-gray-100 transition shadow-lg transform hover:scale-105"
          >
            {t("accessVoterPortalBtn")}
          </button>
          <p className="text-sm text-blue-200 mt-8">
            {t("academicPrototype")}
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 bg-white/70 backdrop-blur-sm border-t border-gray-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-500">
          <p>{t("footerText1")}</p>
          <p className="text-sm mt-2">{t("footerText2")}</p>
        </div>
      </footer>

      {/* Search Modal */}
      {isSearchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Glassmorphic Backdrop overlay */}
          <div 
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md transition-opacity duration-300"
            onClick={() => {
              setIsSearchModalOpen(false);
              setSearchError("");
              setSearchResult(null);
              setSearchQuery("");
            }}
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="relative bg-white/90 backdrop-blur-2xl rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl border border-white/50 z-10 overflow-hidden"
          >
            {/* Background decorative gradient glow */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-36 h-36 bg-gradient-to-br from-blue-400 to-purple-500 rounded-full blur-3xl opacity-30 pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-36 h-36 bg-gradient-to-tr from-yellow-300 to-pink-500 rounded-full blur-3xl opacity-20 pointer-events-none" />

            {/* Modal Header */}
            <div className="flex justify-between items-center mb-6 relative z-10">
              <div>
                <h3 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {t("findYourPollingBooth")}
                </h3>
                <p className="text-gray-500 text-sm mt-1">{t("searchPlaceholder")}</p>
              </div>
              <button
                onClick={() => {
                  setIsSearchModalOpen(false);
                  setSearchError("");
                  setSearchResult(null);
                  setSearchQuery("");
                }}
                className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition flex items-center justify-center border border-slate-200/50"
              >
                <FiX className="text-xl" />
              </button>
            </div>

            {/* Search Input Box */}
            <form onSubmit={handleSearchBooth} className="mb-6 relative z-10">
              <div className="relative">
                <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                <input
                  type="text"
                  placeholder={t("searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-28 py-3.5 bg-slate-50/80 border border-slate-200 rounded-xl font-medium placeholder-slate-400 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  disabled={searching || !searchQuery.trim()}
                  className="absolute right-2 top-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white text-sm font-semibold rounded-lg shadow-md disabled:opacity-50 transition-all"
                >
                  {searching ? t("searching") : t("searchBtn")}
                </button>
              </div>
            </form>

            {/* Error Message */}
            {searchError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 border border-red-100 rounded-xl p-4 flex items-start gap-3 mb-6 relative z-10"
              >
                <FiXCircle className="text-red-500 text-xl flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-red-800 text-sm">{t("searchFailed")}</h4>
                  <p className="text-red-600 text-xs mt-0.5">{searchError}</p>
                </div>
              </motion.div>
            )}

            {/* Search Result / Booth Card */}
            {searchResult && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-50/50 rounded-2xl p-5 border border-slate-100 shadow-sm relative z-10"
              >
                <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-blue-50 flex items-center justify-center border border-blue-100 text-blue-600">
                      {searchResult.profilePic ? (
                        <img src={searchResult.profilePic} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <FiUser className="text-lg" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-800 text-base">{searchResult.name}</h4>
                      <p className="text-slate-400 text-xs font-semibold flex items-center gap-1">
                        <FiHash /> {searchResult.voterId}
                      </p>
                    </div>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-bold border transition-all ${
                    searchResult.hasVoted 
                      ? "bg-green-50 text-green-700 border-green-200" 
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}>
                    {searchResult.hasVoted ? `✓ ${t("voted")}` : `⏳ ${t("notVoted")}`}
                  </span>
                </div>

                <div className="space-y-3.5">
                  <div className="flex items-start gap-3 bg-white p-3.5 rounded-xl border border-slate-200/50">
                    <FiMapPin className="text-purple-600 text-xl mt-0.5" />
                    <div>
                      <span className="text-slate-400 text-xs font-bold uppercase tracking-wider block">{t("assignedPollingBooth")}</span>
                      <span className={`inline-block mt-1.5 px-3.5 py-1.5 rounded-xl text-sm font-extrabold border shadow-sm ${
                        searchResult.boothId === "Booth 1" ? "bg-blue-50 text-blue-700 border-blue-200" :
                        searchResult.boothId === "Booth 2" ? "bg-purple-50 text-purple-700 border-purple-200" :
                        searchResult.boothId === "Booth 3" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                        "bg-slate-50 text-slate-500 border-slate-200"
                      }`}>
                        {searchResult.boothId || t("notAllocatedYet")}
                      </span>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-3 rounded-xl border border-blue-100/30 text-center">
                    {searchResult.boothId ? (
                      <p className="text-blue-800 text-xs font-medium">
                        📍 {t("reportToBooth", { booth: searchResult.boothId })}
                      </p>
                    ) : (
                      <p className="text-slate-600 text-xs font-medium">
                        ⏳ {t("assignmentPending")}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      )}

      {/* Tailwind custom animation classes */}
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

export default Home;