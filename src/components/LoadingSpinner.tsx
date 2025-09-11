import React from "react";
import "./Components.css";

interface LoadingSpinnerProps {
  size?: "small" | "medium" | "large";
  message?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = "medium",
  message = "Loading...",
}) => {
  const sizeClasses = {
    small: "w-4 h-4",
    medium: "w-8 h-8",
    large: "w-12 h-12",
  };

  return (
    <div className="loading-spinner">
      <div className={`spinner ${sizeClasses[size]}`}></div>
      {message && (
        <p
          style={{
            marginTop: "1rem",
            color: "#718096",
            fontSize: "0.9rem",
            fontWeight: 500,
          }}
        >
          {message}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;
