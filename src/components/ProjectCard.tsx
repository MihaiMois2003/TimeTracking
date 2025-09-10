import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../hooks/reduxHooks";
import {
  selectIsTimerRunning,
  selectTimerCurrentTime,
  loadActiveSession,
  updateTimerTime,
} from "../store/slices/timerSlice";
import type { Project } from "../types";
import { formatDuration, formatDateTime } from "../utils/timeUtils";

interface ProjectCardProps {
  project: Project;
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project }) => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  // Timer state from Redux
  const isRunning = useAppSelector(selectIsTimerRunning(project.id));
  const currentTime = useAppSelector(selectTimerCurrentTime(project.id));

  // Local state for UI updates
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

    setDisplayTime(currentTime);

    const interval = setInterval(() => {
      const newTime = Date.now() - (Date.now() - currentTime);
      setDisplayTime((prev) => prev + 1000);

      // Update Redux state every 10 seconds to reduce overhead
      if (Math.floor(newTime / 1000) % 10 === 0) {
        dispatch(
          updateTimerTime({
            projectId: project.id,
            currentTime: newTime,
          })
        );
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, currentTime, dispatch, project.id]);

  const handleCardClick = () => {
    navigate(`/project/${project.id}`);
  };

  const getLatestSession = () => {
    // This would ideally come from Redux state with session data
    // For now, we'll show basic project info
    return {
      startedAt: project.createdAt,
      endedAt: project.endedAt,
    };
  };

  const session = getLatestSession();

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
                ⏱️ {formatDuration(displayTime)}
              </div>
            )}

            {/* Show total project time */}
            {project.totalTime > 0 && (
              <div className="status-item">
                <strong>Total: {formatDuration(project.totalTime)}</strong>
              </div>
            )}
          </div>
        </div>

        <div className="project-status">
          {session.startedAt && (
            <div className="status-item">
              <span>Started:</span>
              <span className="status-time">
                {formatDateTime(session.startedAt)}
              </span>
            </div>
          )}

          {session.endedAt && project.status === "ended" && (
            <div className="status-item">
              <span>Ended:</span>
              <span className="status-time">
                {formatDateTime(session.endedAt)}
              </span>
            </div>
          )}

          {isRunning && (
            <div className="status-item">
              <span style={{ color: "#10b981", fontWeight: 600 }}>
                🔴 Recording...
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
