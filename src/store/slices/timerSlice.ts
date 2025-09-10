import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { TimeSession } from "../../types";
import { FirebaseService } from "../../services/firebaseService";

interface ActiveSession {
  projectId: string;
  session: TimeSession;
  startTime: number; // timestamp when started
  elapsedTime: number; // milliseconds elapsed
}

interface TimerState {
  activeSessions: { [projectId: string]: ActiveSession };
  loading: boolean;
  error: string | null;
}

const initialState: TimerState = {
  activeSessions: {},
  loading: false,
  error: null,
};

// Async thunks
export const startTimer = createAsyncThunk(
  "timer/startTimer",
  async (projectId: string, { rejectWithValue, getState }) => {
    try {
      const state = getState() as { timer: TimerState };

      // Check if timer is already running for this project
      if (state.timer.activeSessions[projectId]) {
        throw new Error("Timer already running for this project");
      }

      const session = await FirebaseService.createSession(projectId);
      const startTime = Date.now();

      // Save to localStorage for persistence
      const persistenceKey = `timer_${projectId}`;
      localStorage.setItem(
        persistenceKey,
        JSON.stringify({
          sessionId: session.id,
          startTime,
          projectId,
        })
      );

      return { projectId, session, startTime };
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to start timer");
    }
  }
);

export const stopTimer = createAsyncThunk(
  "timer/stopTimer",
  async (projectId: string, { rejectWithValue, getState }) => {
    try {
      const state = getState() as { timer: TimerState };
      const activeSession = state.timer.activeSessions[projectId];

      if (!activeSession) {
        throw new Error("No active timer found for this project");
      }

      await FirebaseService.endSession(activeSession.session.id);

      // Clear persistence
      const persistenceKey = `timer_${projectId}`;
      localStorage.removeItem(persistenceKey);

      return projectId;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to stop timer");
    }
  }
);

export const loadActiveSession = createAsyncThunk(
  "timer/loadActiveSession",
  async (projectId: string, { rejectWithValue }) => {
    try {
      // Check Firebase for active session
      const session = await FirebaseService.getActiveSession(projectId);
      if (!session) {
        // Clean up any stale localStorage
        const persistenceKey = `timer_${projectId}`;
        localStorage.removeItem(persistenceKey);
        return null;
      }

      const startTime = session.startTime.getTime();
      const elapsedTime = Date.now() - startTime;

      // Update localStorage to current state
      const persistenceKey = `timer_${projectId}`;
      localStorage.setItem(
        persistenceKey,
        JSON.stringify({
          sessionId: session.id,
          startTime,
          projectId,
        })
      );

      return { projectId, session, startTime, elapsedTime };
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to load active session");
    }
  }
);

const timerSlice = createSlice({
  name: "timer",
  initialState,
  reducers: {
    // Update elapsed time for live display
    tickTimer: (state, action: PayloadAction<string>) => {
      const projectId = action.payload;
      const activeSession = state.activeSessions[projectId];
      if (activeSession) {
        const now = Date.now();
        activeSession.elapsedTime = now - activeSession.startTime;
      }
    },
    clearError: (state) => {
      state.error = null;
    },
    // For cleaning up timers when projects are deleted
    removeActiveSession: (state, action: PayloadAction<string>) => {
      const projectId = action.payload;
      delete state.activeSessions[projectId];

      // Clear persistence
      const persistenceKey = `timer_${projectId}`;
      localStorage.removeItem(persistenceKey);
    },
  },
  extraReducers: (builder) => {
    builder
      // Start timer
      .addCase(startTimer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(startTimer.fulfilled, (state, action) => {
        state.loading = false;
        const { projectId, session, startTime } = action.payload;
        state.activeSessions[projectId] = {
          projectId,
          session,
          startTime,
          elapsedTime: 0,
        };
      })
      .addCase(startTimer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Stop timer
      .addCase(stopTimer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(stopTimer.fulfilled, (state, action) => {
        state.loading = false;
        const projectId = action.payload;
        delete state.activeSessions[projectId];
      })
      .addCase(stopTimer.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Load active session
      .addCase(loadActiveSession.fulfilled, (state, action) => {
        if (action.payload) {
          const { projectId, session, startTime, elapsedTime } = action.payload;
          state.activeSessions[projectId] = {
            projectId,
            session,
            startTime,
            elapsedTime,
          };
        }
      });
  },
});

export const { tickTimer, clearError, removeActiveSession } =
  timerSlice.actions;

export default timerSlice.reducer;

// Selectors
export const selectActiveSession =
  (projectId: string) => (state: { timer: TimerState }) =>
    state.timer.activeSessions[projectId];

export const selectIsTimerRunning =
  (projectId: string) => (state: { timer: TimerState }) =>
    !!state.timer.activeSessions[projectId];

export const selectTimerElapsedTime =
  (projectId: string) => (state: { timer: TimerState }) =>
    state.timer.activeSessions[projectId]?.elapsedTime || 0;

export const selectAllActiveSessions = (state: { timer: TimerState }) =>
  state.timer.activeSessions;

export const selectTimerLoading = (state: { timer: TimerState }) =>
  state.timer.loading;

export const selectTimerError = (state: { timer: TimerState }) =>
  state.timer.error;
