
import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { ref, onValue } from "firebase/database";
import QueueChart from "./QueueChart";
import "./AdminDashboard.css"; 

const AdminDashboard = ({ handleLogout }) => {
  const [queueData, setQueueData] = useState({
    queue_count: 0,
    predicted_wait: 0,
    now_serving: 0,
    last_generated_token: 0,
    cycle_count: 0,
    total_served_count: 0,
  });

  useEffect(() => {
    const queueRef = ref(db, "live_queue");
    const unsubscribe = onValue(queueRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setQueueData(data);
    });
    return () => unsubscribe();
  }, []);

  const handleNextToken = async () => {
    try {
      await fetch("http://127.0.0.1:5000/next_token", { method: "POST" });
    } catch (error) {
      console.error("Failed to call next token:", error);
      alert("Error: Could not connect to the server.");
    }
  };

  const handleResetQueue = async () => {
    if (
      window.confirm(
        "Are you sure you want to reset the entire queue? This will set all token counts to 0."
      )
    ) {
      try {
        await fetch("http://127.0.0.1:5000/reset_queue", { method: "POST" });
      } catch (error) {
        console.error("Failed to reset queue:", error);
        alert("Error: Could not connect to the server.");
      }
    }
  };

  const getStatusColor = (count) => {
    if (count <= 3) return "bg-success";
    if (count <= 7) return "bg-warning";
    return "bg-danger";
  };

  const videoStreamUrl = "http://127.0.0.1:5000/video_feed";

  return (
    <div className="admin-bg min-vh-100 p-4">
      <header className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-4 border-bottom">
        <h1 className="h2 fw-bold text-white mb-2 mb-md-0">
          <i className="bi bi-shield-lock-fill me-3 text-info"></i>
          Admin Dashboard
        </h1>
        <button
          className="btn btn-outline-light d-flex align-items-center gap-2"
          onClick={handleLogout}
        >
          <i className="bi bi-box-arrow-right"></i>
          <span>Logout</span>
        </button>
      </header>

      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <div className="card shadow-lg glass-card h-100">
            <div className="card-header fw-bold bg-dark text-light">
              <i className="bi bi-camera-video-fill me-2 text-info"></i>
              Live Camera Feed
            </div>
            <div className="card-body p-0 d-flex align-items-center justify-content-center bg-dark rounded-bottom">
              <img
                src={videoStreamUrl}
                alt="Live AI Detection Feed"
                style={{
                  width: "100%",
                  height: "auto",
                  objectFit: "contain",
                  borderRadius: "0 0 10px 10px",
                }}
              />
            </div>
          </div>
        </div>

        <div className="col-lg-5 d-flex flex-column gap-4">
          <div className="card shadow-lg glass-card">
            <div className="card-header fw-bold bg-dark text-light">
              <i className="bi bi-ticket-perforated-fill me-2 text-warning"></i>
              Token Control
            </div>
            <div className="card-body">
              <div className="row text-center">
                <div className="col-6 border-end">
                  <h6 className="text-light">Now Serving</h6>
                  <p className="display-4 fw-bold text-success mb-0">
                    {queueData.now_serving}
                  </p>
                </div>
                <div className="col-6">
                  <h6 className="text-light">Last Token Issued</h6>
                  <p className="display-4 fw-bold text-secondary mb-0">
                    {queueData.last_generated_token}
                  </p>
                </div>
              </div>
              <hr />
              <div className="d-grid gap-2">
                <button
                  className="btn btn-primary btn-lg"
                  onClick={handleNextToken}
                  disabled={
                    queueData.total_served_count >=
                    queueData.last_generated_token
                  }
                >
                  <i className="bi bi-arrow-right-circle-fill me-2"></i>Call
                  Next Token
                </button>
                <button
                  className="btn btn-outline-danger mt-2"
                  onClick={handleResetQueue}
                >
                  <i className="bi bi-arrow-counterclockwise me-2"></i>Reset
                  Queue
                </button>
              </div>
            </div>
          </div>

          <div
            className={`card shadow-lg text-white glass-card ${getStatusColor(
              queueData.queue_count
            )}`}
          >
            <div className="card-body text-center">
              <h5 className="card-title">
                <i className="bi bi-people-fill me-2"></i>People in Queue (AI)
              </h5>
              <p className="display-4 fw-bold">{queueData.queue_count}</p>
            </div>
          </div>

          <div className="card shadow-lg glass-card">
            <div className="card-header fw-bold bg-dark text-light">
              <i className="bi bi-arrow-repeat me-2 text-info"></i>Queue Cycle
            </div>
            <div className="card-body text-center">
              <h6 className="text-light">Completed Cycles</h6>
              <p className="display-4 fw-bold text-info mb-0">
                {queueData.cycle_count || 0}
              </p>
              <small className="text-light">
                A cycle completes every 10 tokens served.
              </small>
            </div>
          </div>
        </div>
      </div>

      <div className="card shadow-lg glass-card mt-4">
        <div className="card-header fw-bold bg-dark text-light">
          <i className="bi bi-graph-up me-2 text-success"></i>Queue Trend
        </div>
        <div className="card-body bg-transparent">
          <QueueChart />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
