import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";
import type { Project, CreateProjectData } from "../../types";
import { FirebaseService } from "../../services/firebaseService";

interface ProjectsState {
  projects: Project[];
  loading: boolean;
  error: string | null;
  currentFilter: "all" | "active" | "ended";
}

const initialState: ProjectsState = {
  projects: [],
  loading: false,
  error: null,
  currentFilter: "active",
};

// Async thunks for Firebase operations
export const fetchProjects = createAsyncThunk(
  "projects/fetchProjects",
  async (_, { rejectWithValue }) => {
    try {
      const projects = await FirebaseService.getAllProjects();
      return projects;
    } catch (error) {
      return rejectWithValue("Failed to fetch projects");
    }
  }
);

export const createProject = createAsyncThunk(
  "projects/createProject",
  async (projectData: CreateProjectData, { rejectWithValue }) => {
    try {
      const project = await FirebaseService.createProject(projectData);
      return project;
    } catch (error) {
      return rejectWithValue("Failed to create project");
    }
  }
);

export const updateProject = createAsyncThunk(
  "projects/updateProject",
  async (
    { id, updates }: { id: string; updates: Partial<Project> },
    { rejectWithValue }
  ) => {
    try {
      await FirebaseService.updateProject(id, updates);
      return { id, updates };
    } catch (error) {
      return rejectWithValue("Failed to update project");
    }
  }
);

export const deleteProject = createAsyncThunk(
  "projects/deleteProject",
  async (projectId: string, { rejectWithValue }) => {
    try {
      await FirebaseService.deleteProject(projectId);
      return projectId;
    } catch (error) {
      return rejectWithValue("Failed to delete project");
    }
  }
);

export const endProject = createAsyncThunk(
  "projects/endProject",
  async (projectId: string, { rejectWithValue }) => {
    try {
      // First, end any active sessions
      const activeSession = await FirebaseService.getActiveSession(projectId);
      if (activeSession) {
        await FirebaseService.endSession(activeSession.id);
      }

      // Then mark project as ended
      const updates = {
        status: "ended" as const,
        endedAt: new Date(),
      };

      await FirebaseService.updateProject(projectId, updates);
      return { id: projectId, updates };
    } catch (error) {
      return rejectWithValue("Failed to end project");
    }
  }
);

const projectsSlice = createSlice({
  name: "projects",
  initialState,
  reducers: {
    setProjects: (state, action: PayloadAction<Project[]>) => {
      state.projects = action.payload;
    },
    setFilter: (state, action: PayloadAction<"all" | "active" | "ended">) => {
      state.currentFilter = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    // For real-time updates from Firebase listeners
    addProject: (state, action: PayloadAction<Project>) => {
      const existingIndex = state.projects.findIndex(
        (p) => p.id === action.payload.id
      );
      if (existingIndex >= 0) {
        state.projects[existingIndex] = action.payload;
      } else {
        state.projects.unshift(action.payload);
      }
    },
    removeProject: (state, action: PayloadAction<string>) => {
      state.projects = state.projects.filter((p) => p.id !== action.payload);
    },
    updateProjectInState: (
      state,
      action: PayloadAction<{ id: string; updates: Partial<Project> }>
    ) => {
      const { id, updates } = action.payload;
      const index = state.projects.findIndex((p) => p.id === id);
      if (index >= 0) {
        state.projects[index] = { ...state.projects[index], ...updates };
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch projects
      .addCase(fetchProjects.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        state.loading = false;
        state.projects = action.payload;
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Create project
      .addCase(createProject.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createProject.fulfilled, (state, action) => {
        state.loading = false;
        state.projects.unshift(action.payload);
      })
      .addCase(createProject.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Update project
      .addCase(updateProject.fulfilled, (state, action) => {
        const { id, updates } = action.payload;
        const index = state.projects.findIndex((p) => p.id === id);
        if (index >= 0) {
          state.projects[index] = { ...state.projects[index], ...updates };
        }
      })
      .addCase(updateProject.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      // Delete project
      .addCase(deleteProject.fulfilled, (state, action) => {
        state.projects = state.projects.filter((p) => p.id !== action.payload);
      })
      .addCase(deleteProject.rejected, (state, action) => {
        state.error = action.payload as string;
      })

      // End project
      .addCase(endProject.fulfilled, (state, action) => {
        const { id, updates } = action.payload;
        const index = state.projects.findIndex((p) => p.id === id);
        if (index >= 0) {
          state.projects[index] = { ...state.projects[index], ...updates };
        }
      })
      .addCase(endProject.rejected, (state, action) => {
        state.error = action.payload as string;
      });
  },
});

export const {
  setProjects,
  setFilter,
  clearError,
  addProject,
  removeProject,
  updateProjectInState,
} = projectsSlice.actions;

export default projectsSlice.reducer;

// Selectors
export const selectAllProjects = (state: { projects: ProjectsState }) =>
  state.projects.projects;
export const selectActiveProjects = (state: { projects: ProjectsState }) =>
  state.projects.projects.filter((p) => p.status === "active");
export const selectEndedProjects = (state: { projects: ProjectsState }) =>
  state.projects.projects.filter((p) => p.status === "ended");
export const selectCurrentFilter = (state: { projects: ProjectsState }) =>
  state.projects.currentFilter;
export const selectProjectsLoading = (state: { projects: ProjectsState }) =>
  state.projects.loading;
export const selectProjectsError = (state: { projects: ProjectsState }) =>
  state.projects.error;

export const selectFilteredProjects = (state: { projects: ProjectsState }) => {
  const { projects, currentFilter } = state.projects;
  switch (currentFilter) {
    case "active":
      return projects.filter((p) => p.status === "active");
    case "ended":
      return projects.filter((p) => p.status === "ended");
    default:
      return projects;
  }
};

export const selectProjectStats = (state: { projects: ProjectsState }) => {
  const { projects } = state.projects;
  return {
    total: projects.length,
    active: projects.filter((p) => p.status === "active").length,
    ended: projects.filter((p) => p.status === "ended").length,
  };
};
