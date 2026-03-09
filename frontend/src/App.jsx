// src/App.jsx
import "./App.css";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/authContext";

import Navbar         from "./components/Navbar";
import Footer         from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

import Home           from "./pages/home";
import Login          from "./pages/login";
import Register       from "./pages/register";
import Dashboard      from "./pages/dashboard";
import ForgotPassword from "./pages/forgotPassword";
import ResetPassword  from "./pages/resetPassword";
import Profile        from "./pages/Profile";
import ChangePassword from "./pages/ChangePassword";
import ChangeUsername from "./pages/ChangeUsername";

import OnlyMeSign     from "./pages/OnlyMeSign";
import DocumentSigner from "./pages/DocumentSigner";
import SignaturePage  from "./pages/SignaturePage";
import SignMultiple   from "./pages/SignMultiple";
import SignRequest    from "./pages/SignRequest";   // ← NEW

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
          {/* ── Public Routes ── */}
          <Route path="/"                element={<Home />} />
          <Route path="/login"           element={<Login />} />
          <Route path="/register"        element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password"  element={<ResetPassword />} />

          {/* ── Public signing route — no login required ── */}
          <Route path="/sign-request/:requestId" element={<SignRequest />} /> {/* ← NEW */}

          {/* ── Protected Routes ── */}
          <Route path="/dashboard"        element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/profile"          element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/change-password"  element={<ProtectedRoute><ChangePassword /></ProtectedRoute>} />
          <Route path="/change-username"  element={<ProtectedRoute><ChangeUsername /></ProtectedRoute>} />
          <Route path="/sign-only-me"     element={<ProtectedRoute><OnlyMeSign /></ProtectedRoute>} />
          <Route path="/sign-multiple"    element={<ProtectedRoute><SignMultiple /></ProtectedRoute>} />
          <Route path="/document-signer"  element={<ProtectedRoute><DocumentSigner /></ProtectedRoute>} />
          <Route path="/create-signature" element={<ProtectedRoute><SignaturePage /></ProtectedRoute>} />
        </Routes>
        <Footer />
      </Router>
    </AuthProvider>
  );
}

export default App;