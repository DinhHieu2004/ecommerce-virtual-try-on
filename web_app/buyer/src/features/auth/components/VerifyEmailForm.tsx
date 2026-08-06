import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";
import { authApi } from "../api/authApi";

interface VerifyEmailFormProps {
  onSuccess: () => void;
}

export const VerifyEmailForm = ({ onSuccess }: VerifyEmailFormProps) => {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setMessage(t("auth.verifyInvalidToken"));
        setIsSuccess(false);
        setLoading(false);
        return;
      }

      try {
        const response = await authApi.verifyEmail(token);

        if (response.result) {
          setMessage(t("auth.verifySuccess"));
          setIsSuccess(true);
          setTimeout(() => {
            onSuccess();
          }, 2000);
        } else {
          setMessage(response.message || t("auth.verifyFailed"));
          setIsSuccess(false);
        }
      } catch (error) {
        setMessage(t("auth.verifyConnectionError"));
        setIsSuccess(false);
        console.error("Verify email error:", error);
      } finally {
        setLoading(false);
      }
    };

    void verifyEmail();
  }, [token, onSuccess, t]);

  return (
    <div className="auth-status-panel">
      {loading ? (
        <div>
          <div className="auth-spinner" />
          <p className="auth-status-message">{t("auth.verifyingEmail")}</p>
        </div>
      ) : (
        <div>
          <p className={`auth-status-message ${isSuccess ? "success" : "error"}`}>{message}</p>
          {!isSuccess && (
            <button onClick={onSuccess} className="submit-btn auth-status-action">
              {t("auth.backToLogin")}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
