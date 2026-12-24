import React, { useState } from "react";
import { auth } from "../firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import "./Login.css";

const Login = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState(""); 
  const [error, setError] = useState("");
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [step, setStep] = useState("selectRole"); 

  const handleRoleSelect = (selectedRole) => {
    setRole(selectedRole);
    setStep("enterCredentials"); 
  };

  const handleBack = () => {
    setStep("selectRole"); 
    setError("");
    setIsSigningUp(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (isSigningUp) {
      try {
        await createUserWithEmailAndPassword(auth, email, password);
        onLoginSuccess("User");
      } catch (err) {
        setError("Failed to create account. Email may be in use.");
        console.error(err);
      }
    } else {
      try {
        await signInWithEmailAndPassword(auth, email, password);
        onLoginSuccess(role);
      } catch (err) {
        setError("Failed to log in. Please check your credentials.");
        console.error(err);
      }
    }
  };

  const toggleAuthMode = () => {
    setIsSigningUp(!isSigningUp);
    setError("");
  };

  return (
    <div className="container-fluid p-0">
      <div className="row g-0 full-height-row">
        <div className="col-md-6 login-branding-panel d-none d-md-flex">
          <div>
            <h1 className="display-3 fw-bold">Q-Easy</h1>
            <p className="lead mt-3">The Smart AI Queue Manager</p>
            <p>Email:sasikumar.s9951@gmail.com</p>
            <p>Password:sasi2416</p>
          </div>
        </div>

        <div className="col-md-6 d-flex align-items-center justify-content-center">
          {step === "selectRole" && (
            <div className="text-center">
              <h2 className="fw-light mb-5">Select Your Role</h2>
              <div className="d-grid gap-3 mx-auto" style={{ width: "18rem" }}>
                <button
                  className="btn btn-primary btn-lg"
                  onClick={() => handleRoleSelect("Admin")}
                >
                  Admin
                </button>
                <button
                  className="btn btn-outline-primary btn-lg"
                  onClick={() => handleRoleSelect("User")}
                >
                  User
                </button>
              </div>
            </div>
          )}

          {step === "enterCredentials" && (
            <div className="card shadow-lg border-0" style={{ width: "24rem" }}>
              <div className="card-body p-5">
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <button
                    className="btn btn-sm btn-link p-0"
                    onClick={handleBack}
                  >
                    &larr; Back
                  </button>
                  <h2 className="card-title text-center fw-normal mb-0 fs-4">
                    {role} {isSigningUp ? "Sign Up" : "Login"}
                  </h2>
                  <span style={{ width: "40px" }}></span> 
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="form-floating mb-3">
                    <input
                      type="email"
                      className="form-control"
                      id="floatingInput"
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <label htmlFor="floatingInput">Email address</label>
                  </div>
                  <div className="form-floating mb-3">
                    <input
                      type="password"
                      className="form-control"
                      id="floatingPassword"
                      placeholder="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <label htmlFor="floatingPassword">Password</label>
                  </div>

                  {error && (
                    <div
                      className="alert alert-danger py-2 px-3 small"
                      role="alert"
                    >
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary w-100 mt-3 btn-lg"
                  >
                    {isSigningUp ? "Sign Up" : "Login"}
                  </button>

                  {role === "User" && (
                    <div className="text-center mt-4">
                      <button
                        type="button"
                        className="btn btn-link"
                        onClick={toggleAuthMode}
                      >
                        {isSigningUp
                          ? "Already have an account? Login"
                          : "Don't have an account? Sign Up"}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
