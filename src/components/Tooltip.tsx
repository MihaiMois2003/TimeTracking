import React from "react";
import type { DailyData, MonthlyData } from "../types";
import { formatDuration } from "../utils/timeUtils";
import "./Tooltip.css";

interface TooltipProps {
  visible: boolean;
  x: number;
  y: number;
  type: "day" | "month";
  data: DailyData | MonthlyData | null;
}

const Tooltip: React.FC<TooltipProps> = ({ visible, x, y, type, data }) => {
  if (!visible || !data) return null;

  const renderDayTooltip = (dayData: DailyData) => (
    <div className="tooltip-content">
      <div className="tooltip-header">
        <h4>
          {new Date(dayData.date).toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </h4>
      </div>

      <div className="tooltip-stats">
        <div className="stat-row">
          <span>Total Time:</span>
          <strong>{formatDuration(dayData.totalTime)}</strong>
        </div>
        <div className="stat-row">
          <span>Sessions:</span>
          <strong>{dayData.sessionsCount}</strong>
        </div>
      </div>

      {dayData.sessions.length > 0 && (
        <div className="tooltip-sessions">
          <h5>Sessions:</h5>
          {dayData.sessions.map((session) => (
            <div key={session.id} className="session-item">
              <div className="session-time">
                {session.startTime.toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                  hour12: true,
                })}
                {session.endTime && (
                  <span>
                    {" "}
                    -{" "}
                    {session.endTime.toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </span>
                )}
              </div>
              <div className="session-duration">
                {formatDuration(session.duration)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderMonthTooltip = (monthData: MonthlyData) => (
    <div className="tooltip-content month-tooltip">
      <div className="tooltip-header">
        <h4>
          {monthData.month} {monthData.year}
        </h4>
      </div>

      <div className="tooltip-stats">
        <div className="stat-row">
          <span>Total Time:</span>
          <strong>{formatDuration(monthData.totalTime)}</strong>
        </div>
        <div className="stat-row">
          <span>Total Sessions:</span>
          <strong>{monthData.totalSessions}</strong>
        </div>
        <div className="stat-row">
          <span>Average Daily:</span>
          <strong>{formatDuration(monthData.averageDaily)}</strong>
        </div>
        {monthData.mostProductiveDay && (
          <div className="stat-row">
            <span>Most Productive:</span>
            <strong>
              {new Date(monthData.mostProductiveDay).toLocaleDateString(
                "en-US",
                {
                  month: "short",
                  day: "numeric",
                }
              )}
            </strong>
          </div>
        )}
      </div>

      <div className="tooltip-daily-breakdown">
        <h5>Daily Breakdown:</h5>
        <div className="daily-list">
          {monthData.dailyData
            .filter((day) => day.totalTime > 0)
            .slice(0, 5) // Show only top 5 days
            .map((day) => (
              <div key={day.date} className="daily-item">
                <span className="daily-date">
                  {new Date(day.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                <span className="daily-time">
                  {formatDuration(day.totalTime)}
                </span>
              </div>
            ))}
          {monthData.dailyData.filter((day) => day.totalTime > 0).length >
            5 && (
            <div className="daily-item more">
              <span>
                ... and{" "}
                {monthData.dailyData.filter((day) => day.totalTime > 0).length -
                  5}{" "}
                more days
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`tooltip ${type}-tooltip`}
      style={{
        left: x,
        top: y,
        transform: `translate(${x > window.innerWidth / 2 ? "-100%" : "0"}, ${
          y > window.innerHeight / 2 ? "-100%" : "10px"
        })`,
      }}
    >
      {type === "day"
        ? renderDayTooltip(data as DailyData)
        : renderMonthTooltip(data as MonthlyData)}
    </div>
  );
};

export default Tooltip;
