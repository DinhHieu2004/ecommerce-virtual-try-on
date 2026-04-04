import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { authApi } from "../api/authApi";

interface VerifyEmailFormProps {
  onSuccess: () => void;
}

export const VerifyEmailForm = ({ onSuccess }: VerifyEmailFormProps) => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setMessage("Token không hợp lệ hoặc đã hết hạn.");
        setIsSuccess(false);
        setLoading(false);
        return;
      }

      try {
        const response = await authApi.verifyEmail(token);

        if (response.result) {
          setMessage("Email đã được xác minh thành công! Chuyển hướng đến trang đăng nhập...");
          setIsSuccess(true);
          setTimeout(() => {
            onSuccess();
          }, 2000);
        } else {
          setMessage(response.message || "Xác minh email thất bại.");
          setIsSuccess(false);
        }
      } catch (error) {
        setMessage("Lỗi kết nối. Vui lòng thử lại.");
        setIsSuccess(false);
        console.error("Verify email error:", error);
      } finally {
        setLoading(false);
      }
    };

    verifyEmail();
  }, [token, onSuccess]);

  return (
    <div style={{ textAlign: "center", padding: "40px 20px" }}>
      {loading ? (
        <div>
          <div
            style={{
              width: "50px",
              height: "50px",
              border: "4px solid #f3f4f6",
              borderTop: "4px solid #667eea",
              borderRadius: "50%",
              animation: "spin 1s linear infinite",
              margin: "0 auto 20px",
            }}
          />
          <p style={{ color: "#666" }}>Đang xác minh email...</p>
        </div>
      ) : (
        <div>
          <p
            style={{
              fontSize: "16px",
              color: isSuccess ? "#16a34a" : "#c33",
              marginBottom: "20px",
            }}
          >
            {message}
          </p>
          {!isSuccess && (
            <button
              onClick={onSuccess}
              className="submit-btn"
              style={{ marginTop: "20px" }}
            >
              Quay lại đăng nhập
            </button>
          )}
        </div>
      )}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};
