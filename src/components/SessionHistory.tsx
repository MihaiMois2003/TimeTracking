import React, { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type {
  TimeSession,
  DailyData,
  MonthlyData,
  CalendarDay,
} from "../types";
import { FirebaseService } from "../services/firebaseService";
import {
  getCalendarDays,
  dateToString,
  getMonthName,
  formatDuration,
} from "../utils/timeUtils";
import Tooltip from "./Tooltip";
import "./SessionHistory.css";

interface SessionHistoryProps {
  projectId: string;
}

const SessionHistory: React.FC<SessionHistoryProps> = ({ projectId }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [sessions, setSessions] = useState<TimeSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);

  const getColorForHours = (totalTimeMs: number): string => {
    const hours = totalTimeMs / (1000 * 60 * 60); // Convert to hours

    if (hours === 0) return "transparent"; // No work
    if (hours <= 1) return "#bad1efff";
    if (hours <= 2) return "#a6ccf4ff";
    if (hours <= 3) return "#6ea8f5ff";
    if (hours <= 4) return "#478bf0ff";
    if (hours <= 5) return "#1362eaff";
    return "#2d3748";
  };

  // Tooltip state
  const [tooltip, setTooltip] = useState({
    visible: false,
    x: 0,
    y: 0,
    type: "day" as "day" | "month",
    data: null as DailyData | MonthlyData | null,
  });

  // Load sessions when component mounts or month changes
  useEffect(() => {
    loadSessionsForMonth();
  }, [projectId, currentMonth, currentYear]);

  // Generate calendar days when sessions change
  useEffect(() => {
    generateCalendarDays();
  }, [sessions, currentMonth, currentYear]);

  const loadSessionsForMonth = async () => {
    setLoading(true);
    try {
      // Get all sessions for the project (we'll filter by month in the component)
      const allSessions = await FirebaseService.getProjectSessionHistory(
        projectId
      );
      setSessions(allSessions);
    } catch (error) {
      console.error("Failed to load sessions:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateCalendarDays = () => {
    const days = getCalendarDays(currentYear, currentMonth);

    const calendarData: CalendarDay[] = days.map((date) => {
      const dateStr = dateToString(date);
      const isCurrentMonth = date.getMonth() === currentMonth;

      // Find sessions for this day
      const daySessions = sessions.filter(
        (session) => session.date === dateStr && !session.isActive
      );

      // Calculate total time for the day
      const totalTime = daySessions.reduce(
        (sum, session) => sum + session.duration,
        0
      );

      return {
        date: dateStr,
        dayOfMonth: date.getDate(),
        isCurrentMonth,
        totalTime,
        sessions: daySessions,
        intensity: 0, // We'll calculate this after we have all days
      };
    });

    // Calculate intensity (color) for each day
    const maxTimeInMonth = Math.max(
      ...calendarData.map((day) => day.totalTime)
    );

    calendarData.forEach((day) => {
      if (maxTimeInMonth > 0) {
        day.intensity = day.totalTime / maxTimeInMonth;
      }
    });

    setCalendarDays(calendarData);
  };

  const navigateMonth = (direction: "prev" | "next") => {
    if (direction === "prev") {
      if (currentMonth === 0) {
        setCurrentMonth(11);
        setCurrentYear(currentYear - 1);
      } else {
        setCurrentMonth(currentMonth - 1);
      }
    } else {
      if (currentMonth === 11) {
        setCurrentMonth(0);
        setCurrentYear(currentYear + 1);
      } else {
        setCurrentMonth(currentMonth + 1);
      }
    }
  };

  const handleDayMouseEnter = (event: React.MouseEvent, day: CalendarDay) => {
    const dayData: DailyData = {
      date: day.date,
      totalTime: day.totalTime,
      sessions: day.sessions,
      sessionsCount: day.sessions.length,
    };

    setTooltip({
      visible: true,
      x: event.clientX,
      y: event.clientY,
      type: "day",
      data: dayData,
    });
  };

  const handleMonthMouseEnter = (event: React.MouseEvent) => {
    const currentMonthDays = calendarDays.filter((day) => day.isCurrentMonth);
    const totalTime = currentMonthDays.reduce(
      (sum, day) => sum + day.totalTime,
      0
    );
    const activeDays = currentMonthDays.filter((day) => day.totalTime > 0);
    const averageDaily =
      activeDays.length > 0 ? totalTime / activeDays.length : 0;

    // Find most productive day
    const mostProductiveDay = currentMonthDays.reduce(
      (max, day) => (day.totalTime > max.totalTime ? day : max),
      { totalTime: 0, date: "" }
    );

    const monthData: MonthlyData = {
      month: getMonthName(currentMonth),
      year: currentYear,
      totalTime,
      dailyData: currentMonthDays
        .map((day) => ({
          date: day.date,
          totalTime: day.totalTime,
          sessions: day.sessions,
          sessionsCount: day.sessions.length,
        }))
        .sort((a, b) => b.totalTime - a.totalTime), // Sort by most productive days
      averageDaily,
      mostProductiveDay:
        mostProductiveDay.totalTime > 0 ? mostProductiveDay.date : null,
      totalSessions: currentMonthDays.reduce(
        (sum, day) => sum + day.sessions.length,
        0
      ),
    };

    setTooltip({
      visible: true,
      x: event.clientX,
      y: event.clientY,
      type: "month",
      data: monthData,
    });
  };

  const handleMouseLeave = () => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  };

  if (loading) {
    return (
      <div className="session-history">
        <div className="session-history-header">
          <h3>📊 Session History</h3>
        </div>
        <div className="loading-container">
          <p>Loading session history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="session-history">
      <div className="session-history-header">
        <h3>📊 Session History</h3>
        <div
          className="calendar-navigation"
          onMouseEnter={handleMonthMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <button className="nav-button" onClick={() => navigateMonth("prev")}>
            <ChevronLeft size={16} />
          </button>
          <span className="current-month">
            {getMonthName(currentMonth)} {currentYear}
          </span>
          <button className="nav-button" onClick={() => navigateMonth("next")}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      <div className="calendar-container">
        {/* Calendar days headers */}
        <div className="calendar-header">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div key={day} className="day-header">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="calendar-grid">
          {calendarDays.map((day) => (
            <div
              key={day.date}
              className={`calendar-day ${
                !day.isCurrentMonth ? "other-month" : ""
              }`}
              style={{
                backgroundColor: getColorForHours(day.totalTime),
              }}
              onMouseEnter={(e) =>
                day.totalTime > 0 && handleDayMouseEnter(e, day)
              }
              onMouseLeave={handleMouseLeave}
            >
              <span className="day-number">{day.dayOfMonth}</span>
              {day.totalTime > 0 && (
                <span className="day-time">
                  {formatDuration(day.totalTime)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <Tooltip
        visible={tooltip.visible}
        x={tooltip.x}
        y={tooltip.y}
        type={tooltip.type}
        data={tooltip.data}
      />
    </div>
  );
};

export default SessionHistory;
