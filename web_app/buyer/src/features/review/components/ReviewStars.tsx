import { Star } from "lucide-react";

interface ReviewStarsProps {
  value: number;
  onChange?: (value: number) => void;
  disabled?: boolean;
}

export const ReviewStars = ({ value, onChange, disabled }: ReviewStarsProps) => {
  return (
    <div className="review-stars" aria-label={`Rating ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((rating) => {
        const active = rating <= value;

        return (
          <button
            key={rating}
            type="button"
            className={`review-star ${active ? "active" : ""}`}
            onClick={() => onChange?.(rating)}
            disabled={disabled || !onChange}
            aria-label={`${rating} star${rating > 1 ? "s" : ""}`}
          >
            <Star size={18} fill={active ? "currentColor" : "none"} />
          </button>
        );
      })}
    </div>
  );
};
