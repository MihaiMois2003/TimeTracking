import React from "react";
import { AlertCircle, X } from "lucide-react";
import "./Components.css";

interface ErrorMessageProps {
  message: string;
  type?: "error" | "warning" | "success";
  onClose?: () => void;
  showIcon?: boolean;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({
  message,
  type = "error",
  onClose,
  showIcon = true,
}) => {
  const getClassName = () => {
    const baseClass = "error-message";
    switch (type) {
      case "warning":
        return `${baseClass} warning`;
      case "success":
        return `${baseClass} success`;
      default:
        return baseClass;
    }
  };

  const getIcon = () => {
    switch (type) {
      case "success":
        return "✅";
      case "warning":
        return "⚠️";
      default:
        return <AlertCircle size={16} />;
    }
  };

  return (
    <div className={getClassName()}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
        {showIcon && <span style={{ flexShrink: 0 }}>{getIcon()}</span>}
        <span style={{ flex: 1 }}>{message}</span>
        {onClose && (
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "inherit",
              cursor: "pointer",
              padding: "0.25rem",
              borderRadius: "4px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: 0.8,
              transition: "opacity 0.2s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = "0.8")}
          >
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorMessage;
