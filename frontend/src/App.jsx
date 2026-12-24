import React, { useState, useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import { auth } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

import AdminDashboard from "./components/AdminDashboard";
import UserDashboard from "./components/UserDashboard";
import Login from "./components/Login";

// A wrapper component to handle navigation after login/logout
const AppContent = () => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(localStorage.getItem("userRole") || "");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        // If user logs out, clear role and navigate to login
        localStorage.removeItem("userRole");
        setRole("");
        navigate("/login");
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [navigate]);

  const handleLoginSuccess = (selectedRole) => {
    localStorage.setItem("userRole", selectedRole);
    setRole(selectedRole);
    // Navigate to the correct dashboard after role is set
    if (selectedRole === "Admin") {
      navigate("/admin");
    } else {
      navigate("/user");
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    // onAuthStateChanged will handle the rest
  };

  if (loading) {
    return <div>Loading...</div>; // Or a proper spinner component
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={
          !user ? (
            <Login onLoginSuccess={handleLoginSuccess} />
          ) : (
            <Navigate to={role === "Admin" ? "/admin" : "/user"} />
          )
        }
      />
      <Route
        path="/admin"
        element={
          user && role === "Admin" ? (
            <AdminDashboard handleLogout={handleLogout} />
          ) : (
            <Navigate to="/login" />
          )
        }
      />
      <Route
        path="/user"
        element={
          user && role === "User" ? (
            <UserDashboard handleLogout={handleLogout} />
          ) : (
            <Navigate to="/login" />
          )
        }
      />
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
};

// Main App component wraps everything in the Router
function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}

export default App;
