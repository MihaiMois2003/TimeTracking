import { configureStore } from "@reduxjs/toolkit";
import projectsReducer from "./slices/projectsSlice";
import timerReducer from "./slices/timerSlice";

export const store = configureStore({
  reducer: {
    projects: projectsReducer,
    timer: timerReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these paths in the state for Date objects
        ignoredActionPaths: [
          "payload.createdAt",
          "payload.endedAt",
          "payload.startTime",
          "payload.endTime",
        ],
        ignoredStatePaths: ["projects.projects", "timer.activeSessions"],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
