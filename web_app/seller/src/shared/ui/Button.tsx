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
  const baseStyles = 'font-semibold transition-all';
  const variants = {
    primary: 'text-white hover:opacity-95',
    secondary: 'text-[var(--text)] hover:bg-[var(--surface-2)]',
    danger: 'text-white hover:opacity-95',
  };
  const sizes = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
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
