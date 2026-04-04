import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authApi, saveAuthData } from "../api/authApi";
import type { LoginRequest } from "../api/authApi";
import { useAuth } from "../../../context/AuthContext";

interface LoginFormProps {
    onSuccess: () => void;
    onSwitchToRegister: () => void;
    onForgotPassword: () => void;
}

export const LoginForm = ({
    onSwitchToRegister,
    onForgotPassword,
}: LoginFormProps) => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState<LoginRequest>({
        username: "",
        password: "",
    });
    const [rememberMe, setRememberMe] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();

    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        if (!formData.password) {
            newErrors.password = "Mật khẩu không được để trống";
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
            const response = await authApi.login(formData);
            console.log(response)

            if (response.code === 1000 && response.result) {
                saveAuthData(response.result);
                await login(response.result.token);

                if (rememberMe) {
                    localStorage.setItem("rememberEmail", formData.username);
                } else {
                    localStorage.removeItem("rememberEmail");
                }

                alert("Đăng nhập thành công!");
                navigate("/");
            } else {
                if (response.errors) {
                    const formattedErrors: Record<string, string> = {};

                    Object.entries(response.errors).forEach(([key, value]) => {
                        formattedErrors[key] = Array.isArray(value) ? value[0] : String(value);
                    });

                    setErrors(formattedErrors);
                } else if (response.message) {
                    setErrors({ submit: response.message });
                } else {
                    setErrors({
                        submit: "Email hoặc mật khẩu không chính xác",
                    });
                }
            }
        } catch (error) {
            setErrors({
                submit: "Lỗi kết nối. Vui lòng thử lại.",
            });
            console.error("Login error:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-group">
                <label htmlFor="username">username</label>
                <input
                    type="text"
                    id="username"
                    name="username"
                    placeholder="Nhập username"
                    value={formData.username}
                    onChange={handleChange}
                />
                {errors.username && <span className="error-text">{errors.username}</span>}
            </div>

            <div className="form-group">
                <label htmlFor="password">Mật khẩu</label>
                <input
                    type="password"
                    id="password"
                    name="password"
                    placeholder="Nhập mật khẩu"
                    value={formData.password}
                    onChange={handleChange}
                />
                {errors.password && <span className="error-text">{errors.password}</span>}
            </div>

            <div style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                fontSize: "14px"
            }}>
                <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
                    <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        style={{ cursor: "pointer" }}
                    />
                    Nhớ tôi
                </label>
                <button
                    type="button"
                    onClick={onForgotPassword}
                    className="switch-btn"
                    style={{ padding: 0, textDecoration: "underline" }}
                >
                    Quên mật khẩu?
                </button>
            </div>

            {errors.submit && <div className="error-message">{errors.submit}</div>}

            <button type="submit" className="submit-btn" disabled={loading}>
                {loading ? "Đang xử lý..." : "Đăng nhập"}
            </button>

            <div className="auth-switch">
                <p>
                    Chưa có tài khoản?{" "}
                    <button
                        type="button"
                        onClick={onSwitchToRegister}
                        className="switch-btn"
                    >
                        Đăng ký ngay
                    </button>
                </p>
            </div>
        </form>
    );
};
