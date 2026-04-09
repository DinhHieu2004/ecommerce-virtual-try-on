import React from "react";

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
    style = {},
    ...props
}) => (
    <div
        style={{
            backgroundColor: '#fff',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            transition: 'all 0.2s',
            ...style
        }}
        {...props}
    />
);