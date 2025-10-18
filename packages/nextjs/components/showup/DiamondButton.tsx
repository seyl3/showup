import React from "react";

interface DiamondButtonProps {
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}

export const DiamondButton: React.FC<DiamondButtonProps> = ({ onClick, children, className = "" }) => {
  return (
    <button onClick={onClick} className={`diamond-button ${className}`}>
      <div className="diamond-button-content">{children}</div>
    </button>
  );
};
