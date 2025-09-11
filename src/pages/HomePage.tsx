import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../hooks/reduxHooks";
import {
  fetchProjects,
  setFilter,
  selectFilteredProjects,
  selectProjectStats,
  selectCurrentFilter,
  selectProjectsLoading,
  selectProjectsError,
} from "../store/slices/projectsSlice";
import ProjectCard from "../components/ProjectCard";
import CreateProjectModal from "../components/CreateProjectModal";
import LoadingSpinner from "../components/LoadingSpinner";
import ErrorMessage from "../components/ErrorMessage";
import "./HomePage.css";

const HomePage: React.FC = () => {
  const dispatch = useAppDispatch();
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Redux selectors
  const projects = useAppSelector(selectFilteredProjects);
  const stats = useAppSelector(selectProjectStats);
  const currentFilter = useAppSelector(selectCurrentFilter);
  const loading = useAppSelector(selectProjectsLoading);
  const error = useAppSelector(selectProjectsError);

  // Load projects on component mount
  useEffect(() => {
    dispatch(fetchProjects());
  }, [dispatch]);

  const handleFilterChange = (filter: "all" | "active" | "ended") => {
    dispatch(setFilter(filter));
  };

  const handleCreateProject = () => {
    setShowCreateModal(true);
  };

  const handleCloseModal = () => {
    setShowCreateModal(false);
  };

  const handleClearError = () => {
    // no-op while you add a real "clear error" action in the projects slice
  };

  const renderEmptyState = () => {
    const isActiveFilter = currentFilter === "active";
    const isEndedFilter = currentFilter === "ended";

    return (
      <div className="empty-state">
        <div className="empty-state-icon">
          {isActiveFilter ? "⚡" : isEndedFilter ? "✅" : "📋"}
        </div>
        <h3 className="empty-state-title">
          {isActiveFilter
            ? "No Active Projects"
            : isEndedFilter
            ? "No Completed Projects"
            : "No Projects Yet"}
        </h3>
        <p className="empty-state-subtitle">
          {isActiveFilter
            ? "Start tracking time on a new project!"
            : isEndedFilter
            ? "Complete some projects to see them here."
            : "Create your first project to start tracking time."}
        </p>
        {(currentFilter === "all" || currentFilter === "active") && (
          <button className="empty-state-cta" onClick={handleCreateProject}>
            Create Your First Project
          </button>
        )}
      </div>
    );
  };

  const renderProjectsGrid = () => {
    if (projects.length === 0) {
      return renderEmptyState();
    }

    return (
      <div className="projects-grid">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    );
  };

  if (loading && projects.length === 0) {
    return (
      <div className="home-page">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="home-center-page">
      <div className="home-page">
        {/* Header */}
        <header className="home-header">
          <h1 className="home-title">TimeTracker</h1>
          <p className="home-subtitle">
            Track your projects with precision and style
          </p>
        </header>

        {/* Error Message */}
        {error && <ErrorMessage message={error} onClose={handleClearError} />}

        {/* Stats Bar */}
        <div className="stats-bar">
          <div className="stat-item">
            <span className="stat-number">{stats.total}</span>
            <span className="stat-label">Total Projects</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.active}</span>
            <span className="stat-label">Active Projects</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats.ended}</span>
            <span className="stat-label">Completed Projects</span>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="project-filter">
          <button
            className={`filter-button ${
              currentFilter === "active" ? "active" : ""
            }`}
            onClick={() => handleFilterChange("active")}
          >
            Active ({stats.active})
          </button>
          <button
            className={`filter-button ${
              currentFilter === "ended" ? "active" : ""
            }`}
            onClick={() => handleFilterChange("ended")}
          >
            Completed ({stats.ended})
          </button>
          <button
            className={`filter-button ${
              currentFilter === "all" ? "active" : ""
            }`}
            onClick={() => handleFilterChange("all")}
          >
            All ({stats.total})
          </button>
        </div>

        {/* Projects Container */}
        <div className="projects-container">
          <div className="projects-header">
            <h2 className="projects-title">
              {currentFilter === "active"
                ? "Active Projects"
                : currentFilter === "ended"
                ? "Completed Projects"
                : "All Projects"}
            </h2>
            <p className="projects-count">
              {projects.length} project{projects.length !== 1 ? "s" : ""}
            </p>
          </div>

          {renderProjectsGrid()}
        </div>

        {/* Floating Action Button */}
        <button
          className="fab"
          onClick={handleCreateProject}
          title="Create New Project"
        >
          <Plus size={24} />
        </button>

        {/* Create Project Modal */}
        {showCreateModal && <CreateProjectModal onClose={handleCloseModal} />}
      </div>
    </div>
  );
};

export default HomePage;
