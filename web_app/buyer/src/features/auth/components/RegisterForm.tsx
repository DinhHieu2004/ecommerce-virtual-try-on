import { useState } from "react";
import { authApi } from "../api/authApi";
import type { RegisterRequest } from "../api/authApi";
interface RegisterFormProps {
    onSuccess: () => void;
    onSwitchToLogin: () => void;
}

export const RegisterForm = ({ onSuccess, onSwitchToLogin }: RegisterFormProps) => {
    const [formData, setFormData] = useState<RegisterRequest>({
        email: "",
        password: "",
        fullName: "",
        phone: "",
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        // Email validation
        if (!formData.email) {
            newErrors.email = "Email không được để trống";
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = "Email không hợp lệ";
        }

        // Password validation
        if (!formData.password) {
            newErrors.password = "Mật khẩu không được để trống";
        } else if (formData.password.length < 8) {
            newErrors.password = "Mật khẩu phải có ít nhất 8 ký tự";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
        // Clear error for this field when user starts typing
        if (errors[name]) {
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) return;

        setLoading(true);
        try {
            const response = await authApi.register(formData);

            if (response.result) {
                setSuccessMessage("Đăng ký thành công! Vui lòng kiểm tra email để xác minh tài khoản.");
                setFormData({ email: "", password: "", fullName: "", phone: "" });
                // Auto redirect to login after 2 seconds
                setTimeout(() => {
                    onSuccess();
                    onSwitchToLogin();
                }, 2000);
            } else {
                if (response.errors) {
                    const formattedErrors: Record<string, string> = {};
                    Object.entries(response.errors).forEach(([key, value]) => {
                        formattedErrors[key] = Array.isArray(value) ? value[0] : String(value);
                    });

                    setErrors(formattedErrors);
                } else if (response.message) {
                    setErrors({ submit: response.message });
                }
            }
        } catch (error) {
            setErrors({
                submit: "Lỗi kết nối. Vui lòng thử lại.",
            });
            console.error("Register error:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="auth-form">
            {successMessage && (
                <div className="success-message">{successMessage}</div>
            )}

            <div className="form-group">
                <label htmlFor="email">Email *</label>
                <input
                    type="email"
                    id="email"
                    name="email"
                    placeholder="Nhập email"
                    value={formData.email}
                    onChange={handleChange}
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            <div className="form-group">
                <label htmlFor="fullName">Tên đầy đủ</label>
                <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    placeholder="Nhập tên của bạn (tùy chọn)"
                    value={formData.fullName}
                    onChange={handleChange}
                />
            </div>

            <div className="form-group">
                <label htmlFor="phone">Số điện thoại</label>
                <input
                    type="tel"
                    id="phone"
                    name="phone"
                    placeholder="Nhập số điện thoại (tùy chọn)"
                    value={formData.phone}
                    onChange={handleChange}
                />
            </div>

            <div className="form-group">
                <label htmlFor="password">Mật khẩu *</label>
                <input
                    type="password"
                    id="password"
                    name="password"
                    placeholder="Tối thiểu 8 ký tự"
                    value={formData.password}
                    onChange={handleChange}
                />
                {errors.password && <span className="error-text">{errors.password}</span>}
                <small style={{ color: "#666", marginTop: "4px" }}>
                    Mật khẩu phải có ít nhất 8 ký tự
                </small>
            </div>

            {errors.submit && <div className="error-message">{errors.submit}</div>}

            <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? "Đang xử lý..." : "Đăng ký"}
            </button>

            <div className="auth-switch">
                <p>
                    Đã có tài khoản?{" "}
                    <button
                        type="button"
                        onClick={onSwitchToLogin}
                        className="switch-btn"
                    >
                        Đăng nhập
                    </button>
                </p>
            </div>
        </form>
    );
};

