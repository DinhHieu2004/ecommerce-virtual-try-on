import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { RegisterForm } from "../../features/auth/components/RegisterForm";
import { LoginForm } from "../../features/auth/components/LoginForm";
import { ForgotPasswordForm } from "../../features/auth/components/ForgotPasswordForm";
import { ResetPasswordForm } from "../../features/auth/components/ResetPasswordForm";
import { VerifyEmailForm } from "../../features/auth/components/VerifyEmailForm";
import { Header } from "../../features/header/Header";
import "./AuthPage.css";

type AuthMode = "login" | "register" | "forgot-password" | "reset-password" | "verify-email";

export const AuthPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  
  // Detect mode from URL path first, then from query param
  const urlMode = searchParams.get("mode") as AuthMode | null;
  const pathMode = location.pathname.includes("/verify") 
    ? "verify-email" 
    : location.pathname.includes("/reset-password") 
    ? "reset-password" 
    : null;
  
  const [mode, setMode] = useState<AuthMode>(pathMode || urlMode || "login");

  const handleSwitchToLogin = () => {
    setMode("login");
    navigate("/auth?mode=login");
  };

  const handleSwitchToRegister = () => {
    setMode("register");
    navigate("/auth?mode=register");
  };

  const handleForgotPassword = () => {
    setMode("forgot-password");
    navigate("/auth?mode=forgot-password");
  };

  const handleSuccessReset = () => {
    setMode("login");
    navigate("/auth?mode=login");
  };

  const handleVerifyEmail = () => {
    setMode("login");
    navigate("/auth?mode=login");
  };

  const getHeaderText = () => {
    switch (mode) {
      case "register":
        return t("auth.register");
      case "forgot-password":
        return t("auth.forgotPassword");
      case "reset-password":
        return t("auth.resetPassword");
      case "verify-email":
        return t("auth.verifyEmail");
      default:
        return t("auth.login");
    }
  };

  return (
    <div className="auth-page">
      <Header />
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <h1>{t("header.logo")}</h1>
            <p>{getHeaderText()}</p>
          </div>

          {mode === "login" && (
            <LoginForm
              onSuccess={handleSwitchToLogin}
              onSwitchToRegister={handleSwitchToRegister}
              onForgotPassword={handleForgotPassword}
            />
          )}

          {mode === "register" && (
            <RegisterForm
              onSuccess={handleSwitchToLogin}
              onSwitchToLogin={handleSwitchToLogin}
            />
          )}

          {mode === "forgot-password" && (
            <ForgotPasswordForm
              onSuccess={handleSwitchToLogin}
              onBackToLogin={handleSwitchToLogin}
            />
          )}

          {mode === "reset-password" && (
            <ResetPasswordForm onSuccess={handleSuccessReset} />
          )}

          {mode === "verify-email" && (
            <VerifyEmailForm onSuccess={handleVerifyEmail} />
          )}
        </div>
      </div>
    </div>
  );
};
