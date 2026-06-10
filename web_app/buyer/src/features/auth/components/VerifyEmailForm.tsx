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
    <div className="auth-status-panel">
      {loading ? (
        <div>
          <div className="auth-spinner" />
          <p className="auth-status-message">Đang xác minh email...</p>
        </div>
      ) : (
        <div>
          <p className={`auth-status-message ${isSuccess ? "success" : "error"}`}>
            {message}
          </p>
          {!isSuccess && (
            <button onClick={onSuccess} className="submit-btn auth-status-action">
              Quay lại đăng nhập
            </button>
          )}
        </div>
      )}
    </div>
  );
};
