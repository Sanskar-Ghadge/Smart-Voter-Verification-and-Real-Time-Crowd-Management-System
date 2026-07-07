import { Routes, Route } from "react-router-dom";

import Auth from "./pages/Auth";
import VoterLogin from "./pages/VoterLogin";
import Signup from "./pages/Signup";
import OfficerLogin from "./pages/OfficerLogin";
import Home from "./pages/Home";
import OfficerPanel from "./pages/OfficerPanel";
import Crowd from "./pages/Crowd";
import VoterProfile from "./pages/VoterProfile";

function App() {
  return (
    <Routes>

      <Route path="/" element={<Auth />} />

      <Route path="/voter-login" element={<VoterLogin />} />
      <Route path="/signup" element={<Signup />} />

      <Route path="/officer-login" element={<OfficerLogin />} />

      <Route path="/home" element={<Home />} />
      <Route path="/officer-panel" element={<OfficerPanel />} />
      <Route path="/crowd" element={<Crowd />} />
      <Route path="/voter-profile" element={<VoterProfile />} />

    </Routes>
  );
}

export default App;