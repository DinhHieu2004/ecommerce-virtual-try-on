import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const baseStyles = `ui-btn ui-btn-${size} font-semibold transition-all`;
  const variants = {
    primary: 'text-white hover:opacity-95',
    secondary: 'text-[var(--text)] hover:bg-[var(--surface-2)]',
    danger: 'text-white hover:opacity-95',
  };
  const sizes = {
    sm: 'text-sm',
    md: 'text-sm',
    lg: 'text-base',
  };

  return (
    <button
      className={`${baseStyles} rounded-[var(--radius-md)] border ${variants[variant]} ${sizes[size]} ${className}`}
      style={
        variant === 'primary'
          ? { backgroundColor: 'var(--primary)', borderColor: 'var(--primary)' }
          : variant === 'secondary'
            ? { backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }
            : { backgroundColor: 'var(--danger)', borderColor: 'var(--danger)' }
      }
      {...props}
    >
      {children}
    </button>
  );
}
