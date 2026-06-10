import React from "react";

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
    style = {},
    ...props
}) => (
    <button
        style={{
            minHeight: '40px',
            padding: '10px 14px',
            borderRadius: '12px',
            fontWeight: '600',
            fontSize: '14px',
            border: '1px solid var(--border)',
            backgroundColor: 'var(--surface)',
            color: 'var(--text)',
            cursor: 'pointer',
            transition: 'border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease',
            ...style
        }}
        {...props}
    />
);
