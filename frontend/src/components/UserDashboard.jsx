import React, { useState, useEffect } from "react";
import { db } from "../firebase";
import { ref, onValue } from "firebase/database";

const UserDashboard = ({ handleLogout }) => {
  const [myToken, setMyToken] = useState(
    () => Number(localStorage.getItem("userToken")) || null
  );

  const [tokenTime, setTokenTime] = useState(
    () => Number(localStorage.getItem("userTokenTime")) || null
  );

  const [elapsedTime, setElapsedTime] = useState("0m 0s");

  const [queueData, setQueueData] = useState({
    queue_count: 0,
    predicted_wait: 0,
    now_serving: 0,
    last_generated_token: 0,
  });

  useEffect(() => {
    const queueRef = ref(db, "live_queue");
    const unsubscribe = onValue(queueRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setQueueData(data);
    });
    return () => unsubscribe();
  }, []);

  // NEW: Effect to run the wait timer
  useEffect(() => {
    if (myToken && tokenTime) {
      const interval = setInterval(() => {
        const now = Date.now();
        const seconds = Math.floor((now - tokenTime) / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        setElapsedTime(`${minutes}m ${remainingSeconds}s`);
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [myToken, tokenTime]);

  const handleGetToken = async () => {
    try {
      const response = await fetch("http://127.0.0.1:5000/get_token", {
        method: "POST",
      });
      const result = await response.json();
      if (result.success) {
        const currentTime = Date.now();
        localStorage.setItem("userToken", result.token);
        localStorage.setItem("userTokenTime", currentTime); // NEW: Save timestamp
        setMyToken(result.token);
        setTokenTime(currentTime); // NEW: Set timestamp in state
      } else {
        alert("Error: Could not get a token.");
      }
    } catch (error) {
      console.error("Failed to get token:", error);
      alert("Error: Could not connect to the server.");
    }
  };

  const handleLeaveQueue = () => {
    localStorage.removeItem("userToken");
    localStorage.removeItem("userTokenTime"); // NEW: Clear timestamp
    setMyToken(null);
    setTokenTime(null); // NEW: Clear timestamp from state
  };

  const getNotification = () => {
    if (!myToken) {
      return {
        title: "Welcome!",
        message: "Get a token to join the queue and see your spot in line.",
        icon: "bi-ticket-detailed-fill",
        color: "text-primary",
      };
    }

    if (myToken <= queueData.now_serving) {
      return {
        title: "It's Your Turn!",
        message: "Please proceed to the counter. Your token has been called.",
        icon: "bi-check-circle-fill",
        color: "text-success",
      };
    }

    const tokensAhead = myToken - queueData.now_serving - 1;

    if (tokensAhead <= 1) {
      return {
        title: "You're Next!",
        message: "Get ready, your turn is coming up very soon.",
        icon: "bi-person-arms-up",
        color: "text-info",
      };
    }

    return {
      title: "You Are in the Queue",
      message: `Your spot is reserved. There are about ${tokensAhead} people ahead of you.`,
      icon: "bi-hourglass-split",
      color: "text-primary",
    };
  };

  const notification = getNotification();

  const getQuoteMessage = () => {
    if (!myToken)
      return "“Patience is the key to a smooth experience. Grab your token and relax!”";
    if (myToken <= queueData.now_serving)
      return "“It’s your moment! Great things come to those who wait.”";
    const tokensAhead = myToken - queueData.now_serving - 1;
    if (tokensAhead === 0) return "“You're next — get ready to shine!”";
    if (tokensAhead <= 3)
      return "“Almost there! Good things are worth waiting for.”";
    if (tokensAhead <= 10)
      return "“Stay calm and sip your coffee ☕ — your turn is coming soon.”";
    return "“Patience is not the ability to wait, but how you act while waiting 😌.”";
  };


  const getProgressPercent = () => {
    if (!myToken || myToken <= queueData.now_serving) return 0;
    const totalSpan = queueData.last_generated_token - queueData.now_serving;
    const userPosition = myToken - queueData.now_serving;
    if (totalSpan <= 0) return 50; 
    return (userPosition / totalSpan) * 100;
  };

  return (
    <div className="dashboard-container bg-light min-vh-100 d-flex flex-column">
      <div className="container-fluid flex-grow-1 d-flex flex-column py-4">
        <div className="bg-white rounded-4 shadow-sm p-4 p-md-5 flex-grow-1 d-flex flex-column">
          <header className="d-flex flex-wrap justify-content-between align-items-center mb-4 pb-4 border-bottom">
            <h1 className="h2 fw-bold text-dark mb-2 mb-md-0">
              <i className="bi bi-person-check-fill me-3 text-primary"></i>
              Live Queue Status
            </h1>
            <button
              className="btn btn-outline-danger d-flex align-items-center gap-2"
              onClick={handleLogout}
            >
              <i className="bi bi-box-arrow-right"></i>
              <span>Logout</span>
            </button>
          </header>

          {myToken ? (
            <div className="row g-4 mb-4 text-center">
              <div className="col-md-6">
                <div className="card h-100 border-0 bg-light rounded-3 shadow-sm">
                  <div className="card-body p-4">
                    <h2 className="h5 text-muted fw-normal mb-2">
                      Now Serving
                    </h2>
                    <p className="display-1 fw-bold text-success mb-0">
                      {queueData.now_serving}
                    </p>
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="card h-100 border-0 bg-primary-subtle rounded-3 shadow-sm">
                  <div className="card-body p-4 d-flex flex-column">
                    <h2 className="h5 text-primary-emphasis fw-normal mb-2">
                      Your Token
                    </h2>
                    <p className="display-1 fw-bold text-primary mb-0">
                      {myToken}
                    </p>
                    <p className="text-muted mt-auto mb-0">
                      <i className="bi bi-stopwatch"></i> Wait Time:{" "}
                      <strong>{elapsedTime}</strong>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="row g-4 mb-3 text-center">
              <div className="col-md-6">
                <div className="card h-100 border-0 bg-light rounded-3 shadow-sm">
                  <div className="card-body p-4">
                    <h2 className="h5 text-muted fw-normal mb-2">
                      People Ahead (AI)
                    </h2>
                    <p className="display-1 fw-bold text-primary mb-0">
                      {queueData.queue_count}
                    </p>
                  </div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="card h-100 border-0 bg-light rounded-3 shadow-sm">
                  <div className="card-body p-4">
                    <h2 className="h5 text-muted fw-normal mb-2">
                      Estimated Wait
                    </h2>
                    <p className="display-1 fw-bold text-warning mb-0">
                      ~{queueData.predicted_wait}
                      <span className="h4 align-baseline ms-1">min</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {myToken && myToken > queueData.now_serving && (
            <div className="my-4">
              <h5 className="text-center text-muted fw-normal mb-3">
                Your Journey in the Queue
              </h5>
              <div className="position-relative" style={{ height: "50px" }}>
                <div
                  className="progress"
                  style={{
                    height: "8px",
                    position: "absolute",
                    top: "50%",
                    transform: "translateY(-50%)",
                    width: "100%",
                  }}
                >
                  <div
                    className="progress-bar bg-success"
                    role="progressbar"
                    style={{ width: "100%" }}
                    aria-valuenow="100"
                    aria-valuemin="0"
                    aria-valuemax="100"
                  ></div>
                </div>
                <div className="position-absolute top-50 start-0 translate-middle text-center">
                  <div
                    className="bg-success rounded-circle d-flex align-items-center justify-content-center"
                    style={{
                      width: "40px",
                      height: "40px",
                      border: "3px solid white",
                    }}
                  >
                    <i className="bi bi-person-check-fill text-white fs-5"></i>
                  </div>
                  <span className="badge bg-success mt-1">
                    Serving: {queueData.now_serving}
                  </span>
                </div>
                <div
                  className="position-absolute top-50 translate-middle text-center"
                  style={{
                    left: `${getProgressPercent()}%`,
                    transition: "left 0.5s ease-in-out",
                  }}
                >
                  <div
                    className="bg-primary rounded-circle d-flex align-items-center justify-content-center"
                    style={{
                      width: "50px",
                      height: "50px",
                      border: "4px solid white",
                      zIndex: 2,
                      boxShadow: "0 0 15px rgba(0, 123, 255, 0.7)",
                    }}
                  >
                    <i className="bi bi-person-fill text-white fs-4"></i>
                  </div>
                  <span className="badge bg-primary mt-1">You: {myToken}</span>
                </div>
                <div className="position-absolute top-50 start-100 translate-middle text-center">
                  <div
                    className="bg-secondary rounded-circle d-flex align-items-center justify-content-center"
                    style={{
                      width: "40px",
                      height: "40px",
                      border: "3px solid white",
                    }}
                  >
                    <i className="bi bi-flag-fill text-white fs-5"></i>
                  </div>
                  <span className="badge bg-secondary mt-1">
                    End: {queueData.last_generated_token}
                  </span>
                </div>
              </div>
            </div>
          )}
          <div className="text-center my-4">
            <div
              className="d-inline-block px-4 py-3 rounded-4 shadow-sm"
              style={{
                background: "linear-gradient(135deg, #e3f2fd, #fce4ec)",
                maxWidth: "600px",
              }}
            >
              <p
                className="fst-italic fw-medium mb-0"
                style={{ fontSize: "1.1rem", color: "#444" }}
              >
                {getQuoteMessage()}
              </p>
            </div>
          </div>

          <div className="action-panel mt-auto">
            <div className="p-4 bg-body-tertiary rounded-3">
              <div className="d-flex align-items-center">
                <i
                  className={`${notification.icon} ${notification.color} fs-2 me-4`}
                ></i>
                <div>
                  <h4 className="mb-1">{notification.title}</h4>
                  <p className="mb-0">{notification.message}</p>
                </div>
                <div className="ms-auto">
                  {!myToken ? (
                    <button
                      className="btn btn-primary btn-lg"
                      onClick={handleGetToken}
                    >
                      Get My Token
                    </button>
                  ) : (
                    <button
                      className="btn btn-outline-danger"
                      onClick={handleLeaveQueue}
                    >
                      Leave Queue
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
