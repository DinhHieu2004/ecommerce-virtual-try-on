import React from "react";

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
    style = {},
    ...props
}) => (
    <div
        style={{
            backgroundColor: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            boxShadow: 'var(--shadow-sm)',
            transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
            ...style
        }}
        {...props}
    />
);
