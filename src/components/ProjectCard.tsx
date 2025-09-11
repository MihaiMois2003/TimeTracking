import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../hooks/reduxHooks";
import {
  selectIsTimerRunning,
  selectTimerElapsedTime,
  loadActiveSession,
  tickTimer,
} from "../store/slices/timerSlice";
import type { Project } from "../types";
import { formatDuration, formatDateTime } from "../utils/timeUtils";
import "./ProjectCard.css";

interface ProjectCardProps {
  project: Project;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // Timer state from Redux
  const isRunning = useAppSelector(selectIsTimerRunning(project.id));
  const elapsedTime = useAppSelector(selectTimerElapsedTime(project.id));

  // Local state for smooth UI updates
  const [displayTime, setDisplayTime] = useState(0);

  // Load active session on mount
  useEffect(() => {
    dispatch(loadActiveSession(project.id));
  }, [dispatch, project.id]);

  // Live timer updates
  useEffect(() => {
    if (!isRunning) {
      setDisplayTime(0);
      return;
    }

    // Update display time immediately
    setDisplayTime(elapsedTime);

    // Set up interval for live updates
    const interval = setInterval(() => {
      dispatch(tickTimer(project.id));
      setDisplayTime((prev) => prev + 1000);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, elapsedTime, dispatch, project.id]);

  const handleCardClick = () => {
    navigate(`/project/${project.id}`);
  };

  const getStatusInfo = () => {
    if (isRunning) {
      return {
        startedAt: new Date(Date.now() - elapsedTime),
        endedAt: null,
      };
    }

    return {
      startedAt: project.createdAt,
      endedAt: project.endedAt,
    };
  };

  const statusInfo = getStatusInfo();

  return (
    <div
      className={`project-card ${project.status} ${isRunning ? "running" : ""}`}
      onClick={handleCardClick}
    >
      <div className="project-card-content">
        <div className="project-info">
          <h3 className="project-name">{project.name}</h3>
          {project.description && (
            <p className="project-description">{project.description}</p>
          )}

          <div className="project-meta">
            {/* Show live timer if running */}
            {isRunning && (
              <div className="project-timer">
                🔴 {formatDuration(displayTime)}
              </div>
            )}

            {/* Show total project time if not running and has time */}
            {!isRunning && project.totalTime > 0 && (
              <div className="status-item">
                <strong>Total: {formatDuration(project.totalTime)}</strong>
              </div>
            )}
          </div>
        </div>

        <div className="project-status">
          {statusInfo.startedAt && (
            <div className="status-item">
              <span>Started:</span>
              <span className="status-time">
                {formatDateTime(statusInfo.startedAt)}
              </span>
            </div>
          )}

          {statusInfo.endedAt && project.status === "ended" && (
            <div className="status-item">
              <span>Ended:</span>
              <span className="status-time">
                {formatDateTime(statusInfo.endedAt)}
              </span>
            </div>
          )}

          {isRunning && (
            <div className="status-item">
              <span style={{ color: "#10b981", fontWeight: 600 }}>
                🟢 Running...
              </span>
            </div>
          )}

          {project.status === "ended" && !isRunning && (
            <div className="status-item">
              <span style={{ color: "#f59e0b", fontWeight: 600 }}>
                ✅ Completed
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
