import React from "react";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  hoverable = false,
  className = "",
  children,
  ...props
}) => {
  return (
    <div
      className={`
        bg-[var(--surface)] 
        border border-[var(--border)] 
        rounded-[var(--radius-lg)] 
        shadow-sm 
        transition-all duration-200
        ${hoverable ? "hover:shadow-md hover:-translate-y-0.5 hover:border-[var(--border-strong)] cursor-pointer" : ""}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};
