export interface Project {
  id: string;
  name: string;
  description: string;
  status: "active" | "ended";
  createdAt: Date;
  endedAt: Date | null;
  totalTime: number; // in milliseconds
}

export interface TimeSession {
  id: string;
  projectId: string;
  startTime: Date;
  endTime: Date | null;
  duration: number; // in milliseconds
  isActive: boolean;
  date: string; // YYYY-MM-DD format for daily grouping
}

export interface DailyStats {
  date: string;
  totalTime: number;
  sessionsCount: number;
}

export interface ProjectStats {
  totalTime: number;
  dailyStats: DailyStats[];
  totalSessions: number;
}

export interface CreateProjectData {
  name: string;
  description: string;
}
