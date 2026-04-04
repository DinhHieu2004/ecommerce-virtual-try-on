import React from "react";

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement>> = ({
    style = {},
    ...props
}) => (
    <button
        style={{
            padding: '8px 12px',
            borderRadius: '6px',
            fontWeight: '500',
            fontSize: '14px',
            border: '1px solid #e5e7eb',
            backgroundColor: '#fff',
            cursor: 'pointer',
            transition: 'all 0.2s',
            ...style
        }}
        {...props}
    />
);