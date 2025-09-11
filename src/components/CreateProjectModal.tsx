import React, { useState } from "react";
import { useAppDispatch, useAppSelector } from "../hooks/reduxHooks";
import {
  createProject,
  selectProjectsLoading,
} from "../store/slices/projectsSlice";
import type { CreateProjectData } from "../types";
import "./Modal.css";

interface CreateProjectModalProps {
  onClose: () => void;
}

const CreateProjectModal: React.FC<CreateProjectModalProps> = ({ onClose }) => {
  const dispatch = useAppDispatch();
  const loading = useAppSelector(selectProjectsLoading);

  const [formData, setFormData] = useState<CreateProjectData>({
    name: "",
    description: "",
  });

  const [errors, setErrors] = useState<{
    name?: string;
    description?: string;
  }>({});

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    // Clear error when user starts typing
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Project name is required";
    } else if (formData.name.trim().length < 3) {
      newErrors.name = "Project name must be at least 3 characters";
    } else if (formData.name.trim().length > 50) {
      newErrors.name = "Project name must be less than 50 characters";
    }

    if (formData.description && formData.description.trim().length > 200) {
      newErrors.description = "Description must be less than 200 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await dispatch(
        createProject({
          name: formData.name.trim(),
          description: formData.description.trim(),
        })
      ).unwrap();

      onClose();
    } catch (error) {
      // Error is handled by Redux state
      console.error("Failed to create project:", error);
    }
  };

  const handleCancel = () => {
    onClose();
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Create New Project</h2>
          <p className="modal-subtitle">
            Start tracking time on your next amazing project
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              Project Name *
            </label>
            <input
              type="text"
              id="name"
              name="name"
              className={`form-input ${errors.name ? "error" : ""}`}
              placeholder="Enter project name..."
              value={formData.name}
              onChange={handleInputChange}
              autoFocus
              disabled={loading}
            />
            {errors.name && (
              <div
                className="error-message"
                style={{
                  margin: "0.5rem 0 0 0",
                  padding: "0.5rem",
                  fontSize: "0.85rem",
                }}
              >
                {errors.name}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="description" className="form-label">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              className={`form-input form-textarea ${
                errors.description ? "error" : ""
              }`}
              placeholder="What's this project about? (optional)"
              value={formData.description}
              onChange={handleInputChange}
              disabled={loading}
              rows={4}
            />
            {errors.description && (
              <div
                className="error-message"
                style={{
                  margin: "0.5rem 0 0 0",
                  padding: "0.5rem",
                  fontSize: "0.85rem",
                }}
              >
                {errors.description}
              </div>
            )}
            <div
              style={{
                fontSize: "0.8rem",
                color: "#718096",
                marginTop: "0.5rem",
              }}
            >
              {formData.description.length}/200 characters
            </div>
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`btn btn-primary ${loading ? "btn-loading" : ""}`}
              disabled={loading || !formData.name.trim()}
            >
              {loading ? "Creating..." : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProjectModal;
