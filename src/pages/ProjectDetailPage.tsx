import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Play, Square, StopCircle, Trash2 } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../hooks/reduxHooks";
import {
  selectAllProjects,
  selectProjectsLoading,
  selectProjectsError,
  deleteProject,
  endProject,
  fetchProjects,
} from "../store/slices/projectsSlice";
import {
  startTimer,
  stopTimer,
  selectIsTimerRunning,
  selectTimerElapsedTime,
  selectTimerLoading,
  selectTimerError,
  loadActiveSession,
  tickTimer,
} from "../store/slices/timerSlice";
import { formatDuration, formatDateTime } from "../utils/timeUtils";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorMessage from "../components/ErrorMessage";

const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // Local state
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [displayTime, setDisplayTime] = useState(0);

  // Redux selectors
  const projects = useAppSelector(selectAllProjects);
  const projectsLoading = useAppSelector(selectProjectsLoading);
  const projectsError = useAppSelector(selectProjectsError);

  const isTimerRunning = useAppSelector(selectIsTimerRunning(id!));
  const elapsedTime = useAppSelector(selectTimerElapsedTime(id!));
  const timerLoading = useAppSelector(selectTimerLoading);
  const timerError = useAppSelector(selectTimerError);

  // Find the current project
  const project = projects.find((p) => p.id === id);

  // Load project and active session on mount
  useEffect(() => {
    dispatch(fetchProjects());
    if (id) {
      dispatch(loadActiveSession(id));
    }
  }, [dispatch, id]);

  // Live timer updates
  useEffect(() => {
    if (!isTimerRunning) {
      setDisplayTime(project?.totalTime || 0);
      return;
    }

    // Update display time immediately
    setDisplayTime(elapsedTime);

    // Set up interval for live updates
    const interval = setInterval(() => {
      dispatch(tickTimer(id!));
      setDisplayTime((prev) => prev + 1000);
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning, elapsedTime, dispatch, id, project?.totalTime]);

  // Redirect if project not found
  useEffect(() => {
    if (!projectsLoading && !project && id) {
      navigate("/");
    }
  }, [project, projectsLoading, navigate, id]);

  const handleStartTimer = async () => {
    if (!id) return;

    try {
      await dispatch(startTimer(id)).unwrap();
    } catch (error) {
      console.error("Failed to start timer:", error);
    }
  };

  const handleStopTimer = async () => {
    if (!id) return;

    try {
      await dispatch(stopTimer(id)).unwrap();
      // Refresh projects to get updated total time
      await dispatch(fetchProjects());
    } catch (error) {
      console.error("Failed to stop timer:", error);
    }
  };

  const handleEndProject = async () => {
    if (!id) return;

    try {
      await dispatch(endProject(id)).unwrap();
      // Refresh projects to get updated state
      await dispatch(fetchProjects());
      setShowEndConfirm(false);
    } catch (error) {
      console.error("Failed to end project:", error);
    }
  };

  const handleDeleteProject = async () => {
    if (!id) return;

    try {
      await dispatch(deleteProject(id)).unwrap();
      navigate("/");
    } catch (error) {
      console.error("Failed to delete project:", error);
    }
  };

  const getTimerButtonText = () => {
    if (timerLoading) return "Loading...";

    if (!project) return "Project Not Found";

    if (project.status === "ended") return "Project Ended";

    if (isTimerRunning) return "Clock Out";

    // Check if this project has ever been started
    const hasBeenStarted = project.totalTime > 0;
    return hasBeenStarted ? "Clock In" : "Begin Project";
  };

  const getTimerButtonIcon = () => {
    if (isTimerRunning) return <Square size={20} />;
    return <Play size={20} />;
  };

  if (projectsLoading) {
    return (
      <div className="home-page">
        <LoadingSpinner message="Loading project..." />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="home-page">
        <ErrorMessage message="Project not found" />
        <button className="btn btn-primary" onClick={() => navigate("/")}>
          Go Back Home
        </button>
      </div>
    );
  }

  return (
    <div className="home-page">
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <button
          className="btn btn-secondary"
          onClick={() => navigate("/")}
          style={{ marginBottom: "1rem" }}
        >
          <ArrowLeft size={16} />
          Back to Projects
        </button>

        <h1
          className="home-title"
          style={{ fontSize: "2rem", marginBottom: "0.5rem" }}
        >
          {project.name}
        </h1>

        {project.description && (
          <p className="home-subtitle" style={{ fontSize: "1rem" }}>
            {project.description}
          </p>
        )}
      </div>

      {/* Errors */}
      {(projectsError || timerError) && (
        <ErrorMessage message={projectsError || timerError || ""} />
      )}

      {/* Main Content */}
      <div className="projects-container">
        {/* Timer Section */}
        <div
          style={{
            textAlign: "center",
            marginBottom: "2rem",
            padding: "2rem",
            background: isTimerRunning
              ? "linear-gradient(135deg, rgba(132, 250, 176, 0.2), rgba(143, 211, 244, 0.2))"
              : project.status === "ended"
              ? "linear-gradient(135deg, rgba(245, 158, 11, 0.2), rgba(251, 191, 36, 0.2))"
              : "rgba(255,255,255,0.7)",
            borderRadius: "16px",
            border: isTimerRunning
              ? "2px solid rgba(132, 250, 176, 0.5)"
              : project.status === "ended"
              ? "2px solid rgba(245, 158, 11, 0.5)"
              : "2px solid rgba(148, 163, 184, 0.3)",
            transition: "all 0.3s ease",
          }}
        >
          <div style={{ marginBottom: "2rem" }}>
            <div
              style={{
                fontSize: "3rem",
                fontWeight: 700,
                color: isTimerRunning
                  ? "#10b981"
                  : project.status === "ended"
                  ? "#f59e0b"
                  : "#4a5568",
                marginBottom: "1rem",
                fontFamily: "monospace",
                letterSpacing: "2px",
              }}
            >
              {formatDuration(displayTime)}
            </div>

            {isTimerRunning && (
              <div
                style={{
                  color: "#10b981",
                  fontSize: "1rem",
                  fontWeight: 600,
                  animation: "pulse 2s infinite",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                }}
              >
                <div
                  style={{
                    width: "8px",
                    height: "8px",
                    backgroundColor: "#ef4444",
                    borderRadius: "50%",
                    animation: "pulse 1s infinite",
                  }}
                ></div>
                Recording Time...
              </div>
            )}

            {project.status === "ended" && !isTimerRunning && (
              <div
                style={{
                  color: "#f59e0b",
                  fontSize: "1rem",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "0.5rem",
                }}
              >
                ✅ Project Completed
              </div>
            )}
          </div>

          {/* Timer Controls */}
          <div
            style={{
              display: "flex",
              gap: "1rem",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            {project.status === "active" && (
              <button
                className={`btn ${
                  isTimerRunning ? "btn-danger" : "btn-success"
                } ${timerLoading ? "btn-loading" : ""}`}
                onClick={isTimerRunning ? handleStopTimer : handleStartTimer}
                disabled={timerLoading}
                style={{ minWidth: "150px" }}
              >
                {getTimerButtonIcon()}
                {getTimerButtonText()}
              </button>
            )}

            {project.status === "active" && !isTimerRunning && (
              <button
                className="btn btn-secondary"
                onClick={() => setShowEndConfirm(true)}
                disabled={timerLoading}
              >
                <StopCircle size={16} />
                End Project
              </button>
            )}
          </div>
        </div>

        {/* Project Info Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: "1rem",
            marginBottom: "2rem",
          }}
        >
          {/* Status Card */}
          <div
            className="stat-card"
            style={{
              background:
                project.status === "active"
                  ? "linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(16, 185, 129, 0.05))"
                  : "linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(245, 158, 11, 0.05))",
              padding: "1.5rem",
              borderRadius: "16px",
              textAlign: "center",
              border:
                project.status === "active"
                  ? "2px solid rgba(16, 185, 129, 0.3)"
                  : "2px solid rgba(245, 158, 11, 0.3)",
            }}
          >
            <h3
              style={{
                marginBottom: "1rem",
                color: "#4a5568",
                fontSize: "0.9rem",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Status
            </h3>
            <span
              style={{
                fontSize: "1.4rem",
                fontWeight: 700,
                color: project.status === "active" ? "#10b981" : "#f59e0b",
                textTransform: "capitalize",
              }}
            >
              {project.status === "active" ? "🟢 Active" : "✅ Completed"}
            </span>
          </div>

          {/* Total Time Card */}
          <div
            className="stat-card"
            style={{
              background:
                "linear-gradient(135deg, rgba(102, 126, 234, 0.1), rgba(102, 126, 234, 0.05))",
              padding: "1.5rem",
              borderRadius: "16px",
              textAlign: "center",
              border: "2px solid rgba(102, 126, 234, 0.3)",
            }}
          >
            <h3
              style={{
                marginBottom: "1rem",
                color: "#4a5568",
                fontSize: "0.9rem",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Total Time
            </h3>
            <span
              style={{
                fontSize: "1.4rem",
                fontWeight: 700,
                color: "#667eea",
                fontFamily: "monospace",
              }}
            >
              {formatDuration(
                project.totalTime + (isTimerRunning ? elapsedTime : 0)
              )}
            </span>
          </div>

          {/* Created Date Card */}
          <div
            className="stat-card"
            style={{
              background: "rgba(255,255,255,0.7)",
              padding: "1.5rem",
              borderRadius: "16px",
              textAlign: "center",
              border: "2px solid rgba(148, 163, 184, 0.3)",
            }}
          >
            <h3
              style={{
                marginBottom: "1rem",
                color: "#4a5568",
                fontSize: "0.9rem",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Created
            </h3>
            <span
              style={{
                fontSize: "0.9rem",
                color: "#718096",
                fontWeight: 500,
              }}
            >
              {formatDateTime(project.createdAt)}
            </span>
          </div>

          {/* Completed Date Card */}
          {project.endedAt && (
            <div
              className="stat-card"
              style={{
                background:
                  "linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(245, 158, 11, 0.05))",
                padding: "1.5rem",
                borderRadius: "16px",
                textAlign: "center",
                border: "2px solid rgba(245, 158, 11, 0.3)",
              }}
            >
              <h3
                style={{
                  marginBottom: "1rem",
                  color: "#4a5568",
                  fontSize: "0.9rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Completed
              </h3>
              <span
                style={{
                  fontSize: "0.9rem",
                  color: "#718096",
                  fontWeight: 500,
                }}
              >
                {formatDateTime(project.endedAt)}
              </span>
            </div>
          )}
        </div>

        {/* Session History - Placeholder */}
        <div
          style={{
            background: "rgba(255,255,255,0.7)",
            padding: "2rem",
            borderRadius: "16px",
            marginBottom: "2rem",
            textAlign: "center",
            border: "2px dashed rgba(148, 163, 184, 0.3)",
          }}
        >
          <h3 style={{ marginBottom: "1rem", color: "#4a5568" }}>
            📊 Session History
          </h3>
          <p
            style={{
              color: "#718096",
              fontStyle: "italic",
              marginBottom: "1rem",
            }}
          >
            Detailed session tracking coming soon!
          </p>
          <p style={{ color: "#718096", fontSize: "0.9rem" }}>
            This will show individual work sessions, daily time breakdowns, and
            productivity insights.
          </p>
        </div>

        {/* Danger Zone */}
        <div
          style={{
            background: "rgba(252, 70, 107, 0.05)",
            border: "2px solid rgba(252, 70, 107, 0.2)",
            padding: "2rem",
            borderRadius: "16px",
          }}
        >
          <h3
            style={{
              marginBottom: "1rem",
              color: "#dc2626",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
            }}
          >
            ⚠️ Danger Zone
          </h3>
          <p
            style={{
              marginBottom: "1.5rem",
              color: "#6b7280",
              fontSize: "0.9rem",
              lineHeight: "1.6",
            }}
          >
            Once you delete this project, there is no going back. All time
            sessions and data will be permanently removed.
          </p>
          <button
            className="btn btn-danger"
            onClick={() => setShowDeleteConfirm(true)}
            disabled={timerLoading || isTimerRunning}
            style={{ opacity: isTimerRunning ? 0.5 : 1 }}
          >
            <Trash2 size={16} />
            Delete Project Forever
          </button>
          {isTimerRunning && (
            <p
              style={{
                fontSize: "0.8rem",
                color: "#dc2626",
                marginTop: "0.5rem",
              }}
            >
              Stop the timer before deleting this project
            </p>
          )}
        </div>
      </div>

      {/* End Project Confirmation Modal */}
      {showEndConfirm && (
        <div className="modal-overlay" onClick={() => setShowEndConfirm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">🛑 End Project?</h2>
              <p className="modal-subtitle">
                Are you sure you want to end this project? Once ended, you
                cannot restart it.
              </p>
            </div>

            <div
              style={{
                background: "rgba(245, 158, 11, 0.1)",
                padding: "1rem",
                borderRadius: "8px",
                marginBottom: "1.5rem",
                border: "1px solid rgba(245, 158, 11, 0.2)",
              }}
            >
              <p
                style={{
                  fontSize: "0.9rem",
                  color: "#92400e",
                  fontWeight: 500,
                }}
              >
                ⚠️ This will stop any active timers and mark the project as
                completed
              </p>
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setShowEndConfirm(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleEndProject}
                disabled={timerLoading}
              >
                <StopCircle size={16} />
                End Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Project Confirmation Modal */}
      {showDeleteConfirm && (
        <div
          className="modal-overlay"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">🗑️ Delete Project?</h2>
              <p className="modal-subtitle">
                This action cannot be undone. This will permanently delete the
                project and all its time sessions.
              </p>
            </div>

            <div
              style={{
                background: "rgba(252, 70, 107, 0.1)",
                padding: "1rem",
                borderRadius: "8px",
                marginBottom: "1.5rem",
                border: "1px solid rgba(252, 70, 107, 0.2)",
              }}
            >
              <p
                style={{
                  fontSize: "0.9rem",
                  color: "#dc2626",
                  fontWeight: 600,
                }}
              >
                ⚠️ Project "{project.name}" will be permanently deleted
              </p>
              <p
                style={{
                  fontSize: "0.8rem",
                  color: "#6b7280",
                  marginTop: "0.5rem",
                }}
              >
                Total time tracked: {formatDuration(project.totalTime)}
              </p>
            </div>

            <div className="modal-actions">
              <button
                className="btn btn-secondary"
                onClick={() => setShowDeleteConfirm(false)}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={handleDeleteProject}
                disabled={timerLoading}
              >
                <Trash2 size={16} />
                Delete Forever
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectDetailPage;
