import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { FiGlobe, FiChevronDown } from "react-icons/fi";

const LanguageContext = createContext();

const translations = {
  en: {
    // Navigation / General
    smartVote: "SmartVote",
    features: "Features",
    howItWorks: "How it works",
    votingRules: "Voting Rules",
    analytics: "Analytics",
    profile: "Profile",
    boothOfficer: "Booth Officer",
    voterPortal: "Voter Portal",
    logout: "Logout",
    dashboard: "Dashboard",
    backToDashboard: "Back to Dashboard",
    loadingProfile: "Loading your voter profile...",
    profileNotFound: "Profile Not Found",
    couldNotFetchDetails: "We could not fetch your voter details. Please sign in again.",
    backToLogin: "Back to Login",

    // Voter Login Page
    voterLogin: "Voter Login",
    accessDashboard: "Access your voting dashboard",
    emailAddress: "Email Address",
    password: "Password",
    rememberMe: "Remember me",
    forgotPassword: "Forgot password?",
    login: "Login",
    secureLogin: "Secure login · 2FA enabled",
    enterValidEmail: "Please enter a valid email",
    loginSuccessful: "Login successful",
    serverError: "Server error",

    // Home Page / Hero
    empoweringDemocracy: "🇮🇳 Empowering Democracy",
    smartVoterTitle: "Smart Voter",
    verificationAndCrowdTitle: "Verification & Crowd Management",
    heroDesc: "Real-time booth status, duplicate prevention, and instant voter confirmation — making every vote count, securely.",
    findMyBooth: "Find My Booth",
    yourBooth: "Your Booth",
    notAllocatedYet: "Not Allocated Yet",
    liveCrowdMap: "Live Crowd Map",
    secure: "Secure",
    realTime: "Real-time",
    votersCount: "10k+ voters",
    currentCrowd: "Current Crowd",
    capacity: "capacity",
    voterStatus: "Voter Status",
    eligibleNotVoted: "Eligible (18+) · Not yet voted",
    lastUpdated: "Last updated: 2 min ago",
    live: "Live",
    intelFeatures: "Intelligent Features",
    featuresSub: "Designed to streamline voting, enhance transparency, and reduce wait times.",
    feature1Title: "Duplicate Prevention",
    feature1Desc: "Real-time verification ensures no voter casts more than one vote.",
    feature2Title: "Booth Locator",
    feature2Desc: "Find your assigned polling booth instantly with integrated maps.",
    feature3Title: "Crowd Analytics",
    feature3Desc: "Live density indicators help you avoid peak hours.",
    feature4Title: "Turnout Trends",
    feature4Desc: "Anonymized participation data to boost transparency.",
    feature5Title: "Booth Officer Interface",
    feature5Desc: "Secure verification and status updates via dedicated portal.",
    feature6Title: "Wait Time Estimation",
    feature6Desc: "AI predicts waiting periods based on current crowd.",
    eligibilityTitle: "Voting Eligibility & Guidelines",
    eligibilitySub: "Your voice matters. Make sure you're ready to vote.",
    eligibilityRule1: "18+ Mandatory",
    eligibilityRule1Desc: "You must be at least 18 years old on the qualifying date. Carry proof of age if needed.",
    eligibilityRule2: "Valid ID Required",
    eligibilityRule2Desc: "Voter ID, Aadhaar, Passport, or other approved government ID.",
    eligibilityRule3: "Registered Constituency",
    eligibilityRule3Desc: "You can only vote at the booth assigned to your registered address.",
    eligibilityCheck: "📋 Quick Eligibility Check",
    age18Above: "Age 18 or above?",
    registeredVoter: "Registered voter?",
    validIdPresent: "Valid ID present?",
    yes: "YES",
    check: "Check",
    verifyMyStatus: "Verify My Status",
    simpleProcess: "Simple, Transparent Process",
    processSub: "From checking your booth to casting your vote — we support you every step.",
    step1Title: "Find Your Booth",
    step1Desc: "Enter your details to locate your assigned polling station and check live crowd.",
    step2Title: "Verify at Entry",
    step2Desc: "Booth officer confirms your identity and marks you as 'arrived' in the system.",
    step3Title: "Vote & Confirm",
    step3Desc: "After voting, your status updates in real-time to prevent duplicate voting.",
    realTimeTurnout: "Real‑time Turnout Trends",
    turnoutSub: "See live crowd distribution and historical turnout — aggregated and anonymized to protect privacy.",
    nonSensitiveAnalytics: "Non-sensitive analytics",
    currentTurnout: "Current turnout",
    yesterdayComparison: "+5% from yesterday",
    peakTime: "Peak time",
    boothWiseCrowd: "Booth-wise crowd",
    voters: "voters",
    dynamicDisclaimer: "* Real-time data, dynamically fetched from voter database",
    readySmarterElection: "Ready for a Smarter Election?",
    readySub: "Join thousands of voters using our platform for a smooth, transparent voting experience.",
    accessVoterPortalBtn: "Access Voter Portal",
    academicPrototype: "⚡ Academic prototype — simulated data, privacy first.",
    footerText1: "© 2025 Smart Voter Verification System — A project for academic demonstration.",
    footerText2: "All voter data is simulated and privacy-protected.",

    // Search Modal
    findYourPollingBooth: "Find Your Polling Booth",
    searchPlaceholder: "e.g. voter@example.com or VOTE12345",
    searchBtn: "Search",
    searching: "Searching...",
    searchFailed: "Search Failed",
    noVoterRecord: "No voter record found. Please verify your Email or Voter ID.",
    voterId: "Voter Card ID",
    voted: "Voted",
    notVoted: "Not Voted",
    assignedPollingBooth: "Assigned Polling Booth",
    reportToBooth: "Please report to {booth} to cast your vote.",
    assignmentPending: "Your polling booth assignment is pending. Please contact the election administrator.",

    // Voter Profile Page
    digitalVoterPass: "Digital Voter Pass",
    generatedSmartCredentials: "Generated smart credentials for frictionless voting",
    smartDemocracy: "SMART DEMOCRACY",
    indiaEPortal: "INDIA E-PORTAL",
    voterPass: "Voter Pass",
    voterName: "Voter Name",
    assignedStation: "Assigned Station",
    securityStatus: "Security Status",
    voteRegistered: "VOTE REGISTERED",
    pendingVerification: "PENDING VERIFICATION",
    secured: "Secured",
    eligible: "Eligible",
    showDigitalPass: "Show this digital pass at the entrance of your polling booth. The Booth Officer will scan the QR code to verify your ID instantly.",
    renderingPass: "Rendering PNG Pass...",
    downloadVoterCardBtn: "Download Voter Card (PNG)",
    physicalBoothReminder: "Please proceed to your physical booth to cast your vote.",
    participationRecorded: "Thank you! Your participation is recorded.",
    participationRecord: "Participation Record",
    voterCardHeader: "Voter Card",
    smartEIDProfile: "Smart Elections ID & Profile",

    // Crowd Page
    liveCrowdDetection: "Live Crowd Detection",
    liveCrowdSub: "Monitor real-time voter turnout and estimated queuing periods at each polling station powered by AI vision telemetry.",
    cameraFeedOffline: "Camera Feed Offline",
    toStartStream: "To start the YOLO stream:",
    retryConnection: "Retry Feed Connection",
    liveCameraAnalysis: "Live Camera Analysis Summary",
    cameraAnalysisSub: "The AI model analyzes local webcam/camera feeds to count voter figures, identify bottleneck thresholds, and log active attendance without registering personal identities.",
    modelAccuracy: "Model Accuracy",
    turnoutSpeed: "Turnout Speed",
    privacyFilter: "Privacy Filter",
    active: "Active",
    constituencyDensity: "Constituency Density",
    crowdAvoidance: "Crowd Avoidance Guide",
    crowdAvoidanceSub: "To secure the fastest turnaround times, we suggest timing your visit to avoid peak occupancy thresholds:",
    idealLunch: "Ideal:",
    idealLunchDesc: "12:00 PM – 2:00 PM (Lunch period)",
    peakAvoid: "Peak (Avoid):",
    peakAvoidDesc: "9:00 AM – 11:30 AM",
    realTimeSync: "Real-time Sync",
    realTimeSyncDesc: "turnout indices refresh automatically every 4 seconds dynamically pulling telemetry statistics from database nodes.",
    voterAnalyticsPanel: "Voter Analytics Panel",
    lowCrowd: "Low crowd (Quick)",
    modCrowd: "Moderate crowd (15m wait)",
    highCrowd: "High density (35m wait)",
    peopleInFrame: "People in Frame",
    crowdLimitAlert: "High Congestion Alert: Crowd exceeds safe limit of 2 people. Consider waiting or choosing another booth.",
  },
  hi: {
    // Navigation / General
    smartVote: "स्मार्टवोट",
    features: "विशेषताएं",
    howItWorks: "यह कैसे काम करता है",
    votingRules: "मतदान के नियम",
    analytics: "आँकड़े",
    profile: "प्रोफ़ाइल",
    boothOfficer: "बूथ अधिकारी",
    voterPortal: "मतदाता पोर्टल",
    logout: "लॉगआउट",
    dashboard: "डैशबोर्ड",
    backToDashboard: "डैशबोर्ड पर वापस जाएं",
    loadingProfile: "आपकी मतदाता प्रोफ़ाइल लोड की जा रही है...",
    profileNotFound: "प्रोफ़ाइल नहीं मिली",
    couldNotFetchDetails: "हम आपकी मतदाता जानकारी नहीं ला सके। कृपया दोबारा साइन इन करें।",
    backToLogin: "लॉगिन पर वापस जाएं",

    // Voter Login Page
    voterLogin: "मतदाता लॉगिन",
    accessDashboard: "अपने मतदान डैशबोर्ड तक पहुँचें",
    emailAddress: "ईमेल पता",
    password: "पासवर्ड",
    rememberMe: "मुझे याद रखें",
    forgotPassword: "पासवर्ड भूल गए?",
    login: "लॉगिन करें",
    secureLogin: "सुरक्षित लॉगिन · 2FA सक्षम",
    enterValidEmail: "कृपया एक वैध ईमेल दर्ज करें",
    loginSuccessful: "लॉगिन सफल रहा",
    serverError: "सर्वर त्रुटि",

    // Home Page / Hero
    empoweringDemocracy: "🇮🇳 लोकतंत्र को सशक्त बनाना",
    smartVoterTitle: "स्मार्ट मतदाता",
    verificationAndCrowdTitle: "सत्यापन और भीड़ प्रबंधन",
    heroDesc: "वास्तविक समय में बूथ की स्थिति, दोहराव की रोकथाम, और त्वरित मतदाता पुष्टि — हर वोट को सुरक्षित रूप से महत्वपूर्ण बनाना।",
    findMyBooth: "मेरा बूथ खोजें",
    yourBooth: "आपका बूथ",
    notAllocatedYet: "अभी आवंटित नहीं हुआ",
    liveCrowdMap: "लाइव भीड़ मानचित्र",
    secure: "सुरक्षित",
    realTime: "वास्तविक समय",
    votersCount: "10k+ मतदाता",
    currentCrowd: "वर्तमान भीड़",
    capacity: "क्षमता",
    voterStatus: "मतदाता स्थिति",
    eligibleNotVoted: "योग्य (18+) · अभी तक मतदान नहीं किया",
    lastUpdated: "अंतिम अपडेट: 2 मिनट पहले",
    live: "लाइव",
    intelFeatures: "बुद्धिमानी विशेषताएं",
    featuresSub: "मतदान को सरल बनाने, पारदर्शिता बढ़ाने और प्रतीक्षा समय को कम करने के लिए डिज़ाइन किया गया।",
    feature1Title: "दोहरे मतदान की रोकथाम",
    feature1Desc: "वास्तविक समय सत्यापन सुनिश्चित करता है कि कोई भी मतदाता एक से अधिक वोट न डाले।",
    feature2Title: "बूथ लोकेटर",
    feature2Desc: "एकीकृत मानचित्रों के साथ तुरंत अपना आवंटित मतदान बूथ खोजें।",
    feature3Title: "भीड़ के आँकड़े",
    feature3Desc: "लाइव भीड़ संकेतक आपको व्यस्त घंटों से बचने में मदद करते हैं।",
    feature4Title: "मतदान के रुझान",
    feature4Desc: "पारदर्शिता बढ़ाने के लिए अनाम भागीदारी डेटा।",
    feature5Title: "बूथ अधिकारी इंटरफ़ेस",
    feature5Desc: "समर्पित पोर्टल के माध्यम से सुरक्षित सत्यापन और स्थिति अपडेट।",
    feature6Title: "प्रतीक्षा समय का अनुमान",
    feature6Desc: "एआई वर्तमान भीड़ के आधार पर प्रतीक्षा अवधि की भविष्यवाणी करता है।",
    eligibilityTitle: "मतदान पात्रता और दिशानिर्देश",
    eligibilitySub: "आपका वोट मायने रखता है। सुनिश्चित करें कि आप मतदान के लिए तैयार हैं।",
    eligibilityRule1: "18+ अनिवार्य",
    eligibilityRule1Desc: "योग्य तिथि पर आपकी आयु कम से कम 18 वर्ष होनी चाहिए। आवश्यकता पड़ने पर आयु का प्रमाण साथ रखें।",
    eligibilityRule2: "वैध आईडी आवश्यक",
    eligibilityRule2Desc: "मतदाता पहचान पत्र, आधार, पासपोर्ट, या अन्य स्वीकृत सरकारी आईडी।",
    eligibilityRule3: "पंजीकृत निर्वाचन क्षेत्र",
    eligibilityRule3Desc: "आप केवल अपने पंजीकृत पते पर आवंटित बूथ पर ही मतदान कर सकते हैं।",
    eligibilityCheck: "📋 त्वरित पात्रता जांच",
    age18Above: "उम्र 18 या उससे अधिक?",
    registeredVoter: "पंजीकृत मतदाता?",
    validIdPresent: "वैध आईडी मौजूद है?",
    yes: "हाँ",
    check: "जांचें",
    verifyMyStatus: "मेरी स्थिति सत्यापित करें",
    simpleProcess: "सरल, पारदर्शी प्रक्रिया",
    processSub: "अपना बूथ खोजने से लेकर अपना वोट डालने तक — हम हर कदम पर आपके साथ हैं।",
    step1Title: "अपना बूथ खोजें",
    step1Desc: "अपने आवंटित मतदान केंद्र का पता लगाने और लाइव भीड़ की जांच करने के लिए अपनी जानकारी दर्ज करें।",
    step2Title: "प्रवेश पर सत्यापन",
    step2Desc: "बूथ अधिकारी आपकी पहचान की पुष्टि करता है और सिस्टम में आपको 'आगमन' के रूप में चिह्नित करता है।",
    step3Title: "वोट और पुष्टि",
    step3Desc: "मतदान के बाद, दोहराव को रोकने के लिए आपकी स्थिति वास्तविक समय में अपडेट हो जाती है।",
    realTimeTurnout: "वास्तविक समय में मतदान के रुझान",
    turnoutSub: "लाइव भीड़ वितरण और ऐतिहासिक मतदान देखें — गोपनीयता की रक्षा के लिए एकत्रित और अनाम।",
    nonSensitiveAnalytics: "गैर-संवेदनशील विश्लेषण",
    currentTurnout: "वर्तमान मतदान",
    yesterdayComparison: "कल से +5%",
    peakTime: "व्यस्त समय",
    boothWiseCrowd: "बूथ-वार भीड़",
    voters: "मतदाता",
    dynamicDisclaimer: "* वास्तविक समय डेटा, मतदाता डेटाबेस से गतिशील रूप से प्राप्त किया गया",
    readySmarterElection: "एक स्मार्ट चुनाव के लिए तैयार हैं?",
    readySub: "एक सहज, पारदर्शी मतदान अनुभव के लिए हमारे मंच का उपयोग करने वाले हजारों मतदाताओं में शामिल हों।",
    accessVoterPortalBtn: "मतदाता पोर्टल खोलें",
    academicPrototype: "⚡ शैक्षणिक प्रोटोटाइप — सिम्युलेटेड डेटा, गोपनीयता सर्वोपरि।",
    footerText1: "© 2025 स्मार्ट मतदाता सत्यापन प्रणाली — शैक्षणिक प्रदर्शन के लिए एक परियोजना।",
    footerText2: "सभी मतदाता डेटा सिम्युलेटेड और गोपनीयता-सुरक्षित हैं।",

    // Search Modal
    findYourPollingBooth: "अपना मतदान केंद्र खोजें",
    searchPlaceholder: "जैसे: voter@example.com या VOTE12345",
    searchBtn: "खोजें",
    searching: "खोज रहे हैं...",
    searchFailed: "खोज विफल रही",
    noVoterRecord: "कोई मतदाता रिकॉर्ड नहीं मिला। कृपया अपने ईमेल या वोटर आईडी की जांच करें।",
    voterId: "मतदाता कार्ड आईडी",
    voted: "मतदान किया",
    notVoted: "मतदान नहीं किया",
    assignedPollingBooth: "आवंटित मतदान केंद्र",
    reportToBooth: "कृपया अपना वोट डालने के लिए {booth} पर रिपोर्ट करें।",
    assignmentPending: "आपका मतदान बूथ आवंटन लंबित है। कृपया चुनाव प्रशासक से संपर्क करें।",

    // Voter Profile Page
    digitalVoterPass: "डिजिटल मतदाता पास",
    generatedSmartCredentials: "बिना किसी बाधा के मतदान के लिए जनरेट किए गए स्मार्ट क्रेडेंशियल",
    smartDemocracy: "स्मार्ट लोकतंत्र",
    indiaEPortal: "भारत ई-पोर्टल",
    voterPass: "मतदाता पास",
    voterName: "मतदाता का नाम",
    assignedStation: "आवंटित स्टेशन",
    securityStatus: "सुरक्षा स्थिति",
    voteRegistered: "वोट दर्ज हो गया",
    pendingVerification: "सत्यापन लंबित है",
    secured: "सुरक्षित",
    eligible: "योग्य",
    showDigitalPass: "अपने मतदान केंद्र के प्रवेश द्वार पर यह डिजिटल पास दिखाएं। बूथ अधिकारी आपकी आईडी को तुरंत सत्यापित करने के लिए क्यूआर कोड को स्कैन करेंगे।",
    renderingPass: "पीएनजी पास रेंडर किया जा रहा है...",
    downloadVoterCardBtn: "मतदाता कार्ड डाउनलोड करें (PNG)",
    physicalBoothReminder: "कृपया अपना वोट डालने के लिए अपने भौतिक बूथ पर जाएं।",
    participationRecorded: "धन्यवाद! आपकी भागीदारी दर्ज कर ली गई है।",
    participationRecord: "भागीदारी रिकॉर्ड",
    voterCardHeader: "मतदाता कार्ड",
    smartEIDProfile: "स्मार्ट इलेक्शन आईडी और प्रोफ़ाइल",

    // Crowd Page
    liveCrowdDetection: "लाइव भीड़ का पता लगाना",
    liveCrowdSub: "एआई विज़न टेलीमेट्री द्वारा संचालित प्रत्येक मतदान केंद्र पर वास्तविक समय में मतदाताओं की संख्या और अनुमानित कतार अवधि की निगरानी करें।",
    cameraFeedOffline: "कैमरा फीड ऑफलाइन",
    toStartStream: "यॉलो (YOLO) स्ट्रीम शुरू करने के लिए:",
    retryConnection: "कनेक्शन पुनः प्रयास करें",
    liveCameraAnalysis: "लाइव कैमरा विश्लेषण सारांश",
    cameraAnalysisSub: "एआई मॉडल व्यक्तिगत पहचान दर्ज किए बिना मतदाताओं की गिनती करने, भीड़ की सीमा की पहचान करने और उपस्थिति दर्ज करने के लिए स्थानीय वेबकैम/कैमरा फीड का विश्लेषण करता है।",
    modelAccuracy: "मॉडल सटीकता",
    turnoutSpeed: "मतदान गति",
    privacyFilter: "गोपनीयता फ़िल्टर",
    active: "सक्रिय",
    constituencyDensity: "निर्वाचन क्षेत्र की भीड़",
    crowdAvoidance: "भीड़ से बचने की गाइड",
    crowdAvoidanceSub: "सबसे तेज़ मतदान समय सुनिश्चित करने के लिए, हम आपको व्यस्त घंटों के दौरान आने से बचने की सलाह देते हैं:",
    idealLunch: "आदर्श समय:",
    idealLunchDesc: "12:00 PM – 2:00 PM (दोपहर के भोजन का समय)",
    peakAvoid: "व्यस्त समय (बचें):",
    peakAvoidDesc: "9:00 AM – 11:30 AM",
    realTimeSync: "वास्तविक समय सिंक",
    realTimeSyncDesc: "डेटाबेस नोड्स से गतिशील रूप से प्राप्त जानकारी के साथ भीड़ के आंकड़े हर 4 सेकंड में स्वचालित रूप से अपडेट होते हैं।",
    voterAnalyticsPanel: "मतदाता विश्लेषण पैनल",
    lowCrowd: "कम भीड़ (त्वरित)",
    modCrowd: "मध्यम भीड़ (15 मिनट प्रतीक्षा)",
    highCrowd: "अधिक भीड़ (35 मिनट प्रतीक्षा)",
    peopleInFrame: "फ्रेम में लोग",
    crowdLimitAlert: "उच्च भीड़ चेतावनी: भीड़ 2 लोगों की सुरक्षित सीमा से अधिक है। कृपया प्रतीक्षा करने या दूसरा बूथ चुनने पर विचार करें।",
  },
  mr: {
    // Navigation / General
    smartVote: "स्मार्टवोट",
    features: "वैशिष्ट्ये",
    howItWorks: "हे कसे कार्य करते",
    votingRules: "मतदानाचे नियम",
    analytics: "आकडेवारी",
    profile: "प्रोफाईल",
    boothOfficer: "बूथ अधिकारी",
    voterPortal: "मतदार पोर्टल",
    logout: "लॉगआउट",
    dashboard: "डॅशबोर्ड",
    backToDashboard: "डॅशबोर्डवर परत जा",
    loadingProfile: "तुमचे मतदार प्रोफाईल लोड होत आहे...",
    profileNotFound: "प्रोफाईल आढळले नाही",
    couldNotFetchDetails: "आम्ही तुमची मतदार माहिती मिळवू शकलो नाही. कृपया पुन्हा साईन इन करा.",
    backToLogin: "लॉगिनवर परत जा",

    // Voter Login Page
    voterLogin: "मतदार लॉगिन",
    accessDashboard: "तुमच्या मतदान डॅशबोर्डवर प्रवेश करा",
    emailAddress: "ईमेल पत्ता",
    password: "पासवर्ड",
    rememberMe: "माझी आठवण ठेवा",
    forgotPassword: "पासवर्ड विसरलात?",
    login: "लॉगिन करा",
    secureLogin: "सुरक्षित लॉगिन · 2FA सक्षम",
    enterValidEmail: "कृपया वैध ईमेल प्रविष्ट करा",
    loginSuccessful: "लॉगिन यशस्वी झाले",
    serverError: "सर्व्हर त्रुटी",

    // Home Page / Hero
    empoweringDemocracy: "🇮🇳 लोकशाहीचे सक्षमीकरण",
    smartVoterTitle: "स्मार्ट मतदार",
    verificationAndCrowdTitle: "पडताळणी आणि गर्दी व्यवस्थापन",
    heroDesc: "रिअल-टाइम बूथची स्थिती, दुहेरी मतदानास प्रतिबंध आणि त्वरित मतदार खात्री — प्रत्येक मत सुरक्षितपणे महत्त्वपूर्ण बनवणे.",
    findMyBooth: "माझे बूथ शोधा",
    yourBooth: "तुमचे बूथ",
    notAllocatedYet: "अजून नियुक्त नाही",
    liveCrowdMap: "लाईव्ह गर्दीचा नकाशा",
    secure: "सुरक्षित",
    realTime: "रिअल-टाइम",
    votersCount: "10k+ मतदार",
    currentCrowd: "सध्याची गर्दी",
    capacity: "क्षमता",
    voterStatus: "मतदार स्थिती",
    eligibleNotVoted: "पात्र (18+) · अजून मतदान केले नाही",
    lastUpdated: "शेवटचे अपडेट: 2 मिनिटांपूर्वी",
    live: "लाईव्ह",
    intelFeatures: "बुद्धिमत्ता वैशिष्ट्ये",
    featuresSub: "मतदान सुलभ करण्यासाठी, पारदर्शकता वाढवण्यासाठी आणि प्रतीक्षा वेळ कमी करण्यासाठी डिझाइन केलेले.",
    feature1Title: "दुहेरी मतदानास प्रतिबंध",
    feature1Desc: "रिअल-टाइम पडताळणी हे सुनिश्चित करते की कोणताही मतदार एकापेक्षा जास्त मत देणार नाही.",
    feature2Title: "बूथ लोकेटर",
    feature2Desc: "एकीकृत नकाशांसह तुमचे नियुक्त मतदान बूथ त्वरित शोधा.",
    feature3Title: "गर्दीचे विश्लेषण",
    feature3Desc: "लाईव्ह गर्दीचे संकेतक तुम्हाला व्यस्त तास टाळण्यास मदत करतात.",
    feature4Title: "मतदानाचे प्रवाह",
    feature4Desc: "पारदर्शकता वाढवण्यासाठी अनामित सहभाग डेटा.",
    feature5Title: "बूथ अधिकारी इंटरफेस",
    feature5Desc: "समर्पित पोर्टलद्वारे सुरक्षित पडताळणी आणि स्थिती अपडेट्स.",
    feature6Title: "प्रतीक्षा वेळेचा अंदाज",
    feature6Desc: "एआय सध्याच्या गर्दीच्या आधारे प्रतीक्षा कालावधीचा अंदाज लावतो.",
    eligibilityTitle: "मतदान पात्रता आणि मार्गदर्शक तत्त्वे",
    eligibilitySub: "तुमचे मत महत्त्वाचे आहे. तुम्ही मतदानासाठी तयार असल्याची खात्री करा.",
    eligibilityRule1: "18+ अनिवार्य",
    eligibilityRule1Desc: "पात्रतेच्या तारखेला तुमचे वय किमान 18 वर्षे असणे आवश्यक आहे. आवश्यक असल्यास वयाचा पुरावा सोबत ठेवा.",
    eligibilityRule2: "वैध ओळखपत्र आवश्यक",
    eligibilityRule2Desc: "मतदार ओळखपत्र, आधार, पासपोर्ट किंवा इतर मंजूर सरकारी ओळखपत्र.",
    eligibilityRule3: "नोंदणीकृत मतदारसंघ",
    eligibilityRule3Desc: "तुम्ही केवळ तुमच्या नोंदणीकृत पत्त्यावर नियुक्त केलेल्या बूथवरच मतदान करू शकता.",
    eligibilityCheck: "📋 द्रुत पात्रता तपासणी",
    age18Above: "वय 18 किंवा त्याहून अधिक?",
    registeredVoter: "नोंदणीकृत मतदार?",
    validIdPresent: "वैध ओळखपत्र जवळ आहे का?",
    yes: "होय",
    check: "तपासा",
    verifyMyStatus: "माझी पात्रता तपासा",
    simpleProcess: "साधी, पारदर्शक प्रक्रिया",
    processSub: "तुमचे बूथ शोधण्यापासून ते मतदानापर्यंत — आम्ही प्रत्येक पाऊल तुमच्या पाठीशी आहोत.",
    step1Title: "तुमचे बूथ शोधा",
    step1Desc: "तुमचे नियुक्त मतदान केंद्र शोधण्यासाठी आणि लाईव्ह गर्दी तपासण्यासाठी तुमची माहिती प्रविष्ट करा.",
    step2Title: "प्रवेशावर पडताळणी",
    step2Desc: "बूथ अधिकारी तुमची ओळख निश्चित करतो आणि सिस्टममध्ये तुम्हाला 'आगमन' म्हणून चिन्हांकित करतो.",
    step3Title: "मतदान आणि खात्री",
    step3Desc: "मतदानानंतर, दुहेरी मतदान रोखण्यासाठी तुमची स्थिती रिअल-टाइममध्ये अपडेट होते.",
    realTimeTurnout: "रिअल-टाइम मतदानाचे कल",
    turnoutSub: "गोपनीयतेचे रक्षण करण्यासाठी एकत्रित आणि अनामित माहितीसह लाईव्ह गर्दीचे वितरण आणि ऐतिहासिक मतदान आकडेवारी पहा.",
    nonSensitiveAnalytics: "अ-संवेदनशील विश्लेषण",
    currentTurnout: "सध्याचे मतदान",
    yesterdayComparison: "कालपेक्षा +५%",
    peakTime: "व्यस्त वेळ",
    boothWiseCrowd: "बूथ-निहाय गर्दी",
    voters: "मतदार",
    dynamicDisclaimer: "* रिअल-टाइम डेटा, मतदार डेटाबेसमधून रिअल-टाइममध्ये प्राप्त केला गेला आहे",
    readySmarterElection: "स्मार्ट निवडणुकीसाठी तयार आहात का?",
    readySub: "सुलभ, पारदर्शक मतदानाच्या अनुभवासाठी आमच्या प्लॅटफॉर्मचा वापर करणाऱ्या हजारो मतदारांमध्ये सामील वी.",
    accessVoterPortalBtn: "मतदार पोर्टल उघडा",
    academicPrototype: "⚡ शैक्षणिक प्रोटोटाइप — सिम्युलेटेड डेटा, गोपनीयतेला प्राधान्य.",
    footerText1: "© 2025 स्मार्ट मतदार पडताळणी प्रणाली — शैक्षणिक प्रात्यक्षिकासाठी एक प्रकल्प.",
    footerText2: "सर्व मतदार डेटा सिम्युलेटेड आणि गोपनीयता-संरक्षित आहे.",

    // Search Modal
    findYourPollingBooth: "तुमचे मतदान केंद्र शोधा",
    searchPlaceholder: "उदा: voter@example.com किंवा VOTE12345",
    searchBtn: "शोधा",
    searching: "शोधत आहे...",
    searchFailed: "शोध अपयशी",
    noVoterRecord: "कोणताही मतदार रेकॉर्ड आढळला नाही. कृपया तुमचे ईमेल किंवा मतदार ओळखपत्र तपासा.",
    voterId: "मतदार ओळखपत्र आयडी",
    voted: "मतदान केले",
    notVoted: "मतदान केले नाही",
    assignedPollingBooth: "नियुक्त मतदान केंद्र",
    reportToBooth: "कृपया तुमचे मत देण्यासाठी {booth} वर उपस्थित राहा.",
    assignmentPending: "तुमचे मतदान बूथ वाटप प्रलंबित आहे. कृपया निवडणूक प्रशासकाशी संपर्क साधा.",

    // Voter Profile Page
    digitalVoterPass: "डिजिटल मतदार पास",
    generatedSmartCredentials: "अडथळामुक्त मतदानासाठी जनरेट केलेली स्मार्ट ओळखपत्रे",
    smartDemocracy: "स्मार्ट लोकशाही",
    indiaEPortal: "भारत ई-पोर्टल",
    voterPass: "मतदार पास",
    voterName: "मतदाराचे नाव",
    assignedStation: "नियुक्त केंद्र",
    securityStatus: "सुरक्षा स्थिती",
    voteRegistered: "मत नोंदवले गेले",
    pendingVerification: "पडताळणी प्रलंबित",
    secured: "सुरक्षित",
    eligible: "पात्र",
    showDigitalPass: "तुमच्या मतदान केंद्राच्या प्रवेशद्वारावर हा डिजिटल पास दाखवा. बूथ अधिकारी तुमची ओळख त्वरित पडताळण्यासाठी क्यूआर कोड स्कॅन करतील.",
    renderingPass: "पीएनजी पास रेंडर होत आहे...",
    downloadVoterCardBtn: "मतदार कार्ड डाउनलोड करा (PNG)",
    physicalBoothReminder: "कृपया तुमचे मत देण्यासाठी तुमच्या प्रत्यक्ष बूथवर जा.",
    participationRecorded: "धन्यवाद! तुमचा सहभाग नोंदवला गेला आहे.",
    participationRecord: "सहभाग नोंद",
    voterCardHeader: "मतदार कार्ड",
    smartEIDProfile: "स्मार्ट इलेक्शन आयडी आणि प्रोफाईल",

    // Crowd Page
    liveCrowdDetection: "गर्दीचा लाईव्ह शोध",
    liveCrowdSub: "एआय व्हिजन टेलिमेट्रीद्वारे संचालित प्रत्येक मतदान केंद्रावरील रिअल-टाइम मतदार उपस्थिती आणि रांगेच्या वेळेवर लक्ष ठेवा.",
    cameraFeedOffline: "कॅमेरा फीड ऑफलाइन",
    toStartStream: "यॉलो (YOLO) प्रवाह सुरू करण्यासाठी:",
    retryConnection: "पुन्हा प्रयत्न करा",
    liveCameraAnalysis: "लाईव्ह कॅमेरा विश्लेषण सारांश",
    cameraAnalysisSub: "एआय मॉडेल वैयक्तिक ओळख न नोंदवता मतदारांची संख्या मोजण्यासाठी, गर्दीची मर्यादा ओळखण्यासाठी आणि उपस्थितीची नोंद करण्यासाठी वेबकॅम/कॅमेरा फीडचे विश्लेषण करते.",
    modelAccuracy: "मॉडेल अचूकता",
    turnoutSpeed: "मतदान वेग",
    privacyFilter: "गोपनीयता फिल्टर",
    active: "सक्रिय",
    constituencyDensity: "मतदारसंघातील गर्दी",
    crowdAvoidance: "गर्दी टाळण्याची मार्गदर्शिका",
    crowdAvoidanceSub: "सर्वात जलद मतदान सुनिश्चित करण्यासाठी, आम्ही तुम्हाला व्यस्त वेळेत मतदान केंद्रावर जाणे टाळण्याचा सल्ला देतो:",
    idealLunch: "आदर्श वेळ:",
    idealLunchDesc: "12:00 PM – 2:00 PM (दुपारच्या जेवणाची वेळ)",
    peakAvoid: "व्यस्त वेळ (टाळा):",
    peakAvoidDesc: "9:00 AM – 11:30 AM",
    realTimeSync: "रिअल-टाइम सिंक",
    realTimeSyncDesc: "डेटाबेस नोड्समधून प्राप्त झालेल्या माहितीसह गर्दीचे आकडे दर ४ सेकंदांनी स्वयंचलितपणे अपडेट होतात.",
    voterAnalyticsPanel: "मतदार विश्लेषण पॅनेल",
    lowCrowd: "कमी गर्दी (त्वरित)",
    modCrowd: "मध्यम गर्दी (१५ मिनिटे प्रतीक्षा)",
    highCrowd: "अधिक गर्दी (३५ मिनिटे प्रतीक्षा)",
    peopleInFrame: "फ्रेममधील लोक",
    crowdLimitAlert: "अति गर्दीची चेतावणी: गर्दी २ लोकांच्या सुरक्षित मर्यादेपेक्षा जास्त आहे. कृपया प्रतीक्षा करण्याचा किंवा दुसरा बूथ निवडण्याचा विचार करा.",
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem("appLanguage");
    console.log("LanguageProvider: Initialized with language:", saved || "en");
    return saved || "en";
  });

  const setLanguage = (lang) => {
    console.log("LanguageProvider: Changing language from", language, "to", lang);
    setLanguageState(lang);
    localStorage.setItem("appLanguage", lang);
  };

  const t = (key, variables = {}) => {
    let text = translations[language]?.[key] || translations["en"]?.[key] || key;
    
    // Simple template string replacement for variables e.g. {booth}
    Object.keys(variables).forEach((vKey) => {
      text = text.replace(new RegExp(`{${vKey}}`, "g"), variables[vKey]);
    });
    
    return text;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

export const LanguageSelector = () => {
  const { language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const options = [
    { code: "en", label: "English", flag: "🇬🇧" },
    { code: "hi", label: "हिंदी", flag: "🇮🇳" },
    { code: "mr", label: "मराठी", flag: "🇮🇳" }
  ];

  const current = options.find((opt) => opt.code === language) || options[0];

  useEffect(() => {
    if (!open) return;

    let active = true;
    const handleOutsideClick = (e) => {
      if (!active) return;
      
      const isInside = containerRef.current && containerRef.current.contains(e.target);
      console.log("LanguageSelector handleOutsideClick - Event Target Tag:", e.target.tagName, "Class:", e.target.className, "Is inside Ref:", isInside);
      
      if (!isInside) {
        console.log("LanguageSelector: Clicked outside container. Closing dropdown.");
        setOpen(false);
      } else {
        console.log("LanguageSelector: Clicked inside container. Keeping open.");
      }
    };

    // Defer adding the event listener to the next event loop tick
    const timer = setTimeout(() => {
      if (active) {
        console.log("LanguageSelector: Registering deferred click and touchstart listeners.");
        document.addEventListener("click", handleOutsideClick);
        document.addEventListener("touchstart", handleOutsideClick);
      }
    }, 0);

    return () => {
      active = false;
      clearTimeout(timer);
      console.log("LanguageSelector: Cleaning up click and touchstart listeners.");
      document.removeEventListener("click", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [open]);

  return (
    <div 
      ref={containerRef}
      className="relative inline-block text-left z-40"
    >
      <button
        type="button"
        onClick={(e) => {
          console.log("LanguageSelector Toggle Clicked! Prev open state:", open, "New open state:", !open);
          setOpen(!open);
        }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-200/80 bg-white/70 hover:bg-white backdrop-blur-md text-sm font-semibold text-gray-700 shadow-sm hover:shadow-md transition-all cursor-pointer select-none"
      >
        <FiGlobe className="text-indigo-600 text-base animate-spin-slow" />
        <span>{current.flag} {current.label}</span>
        <FiChevronDown className={`text-xs text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-36 origin-top-right rounded-xl bg-white/95 backdrop-blur-xl border border-gray-100 shadow-lg ring-1 ring-black/5 focus:outline-none overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="py-1">
            {options.map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  console.log("LanguageSelector Option Selected:", opt.code);
                  setLanguage(opt.code);
                  setOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold hover:bg-indigo-50/50 hover:text-indigo-600 transition cursor-pointer ${
                  language === opt.code ? "bg-indigo-50/80 text-indigo-600 font-bold" : "text-gray-700"
                }`}
              >
                <span className="text-sm">{opt.flag}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
