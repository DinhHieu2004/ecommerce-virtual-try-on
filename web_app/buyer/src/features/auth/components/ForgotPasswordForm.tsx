import { useState } from "react";
import { authApi } from "../api/authApi";
import type { PasswordResetRequest } from "../api/authApi"
interface ForgotPasswordFormProps {
    onSuccess: () => void;
    onBackToLogin: () => void;
}

export const ForgotPasswordForm = ({
    onSuccess,
    onBackToLogin,
}: ForgotPasswordFormProps) => {
    const [email, setEmail] = useState("");
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!email) {
            newErrors.email = "Email không được để trống";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            newErrors.email = "Email không hợp lệ";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);
        try {
            const response = await authApi.requestPasswordReset({ email } as PasswordResetRequest);

            if (response.result) {
                setSuccessMessage("Email hướng dẫn reset mật khẩu đã được gửi. Vui lòng kiểm tra hộp thư của bạn.");
                setEmail("");
                setTimeout(() => {
                    onSuccess();
                    onBackToLogin();
                }, 3000);
            } else {
                // Server doesn't reveal if email exists (for security)
                setSuccessMessage("Nếu email tồn tại, hướng dẫn reset mật khẩu sẽ được gửi.");
            }
        } catch (error) {
            setErrors({
                submit: "Lỗi kết nối. Vui lòng thử lại.",
            });
            console.error("Password reset request error:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                    type="email"
                    id="email"
                    placeholder="Nhập email của bạn"
                    value={email}
                    onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) {
                            setErrors((prev) => {
                                const newErrors = { ...prev };
                                delete newErrors.email;
                                return newErrors;
                            });
                        }
                    }}
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            {successMessage && (
                <div className="success-message">{successMessage}</div>
            )}

            {errors.submit && <div className="error-message">{errors.submit}</div>}

            <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? "Đang xử lý..." : "Gửi hướng dẫn reset"}
            </button>

            <div className="auth-switch">
                <p>
                    <button
                        type="button"
                        onClick={onBackToLogin}
                        className="switch-btn"
                    >
                        Quay lại đăng nhập
                    </button>
                </p>
            </div>
        </form>
    );
};

