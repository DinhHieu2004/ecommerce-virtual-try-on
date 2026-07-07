import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import { Header } from "../../features/header/Header";
import {
  authApi,
  getAccessToken,
  clearAuthData,
} from "../../features/auth/api/authApi";
import type { UserResponse, UpdateProfileRequest } from "../../features/auth/api/authApi";
import { ChangePasswordForm } from "../../features/auth/components/ChangePasswordForm";
import "./ProfilePage.css";

export const ProfilePage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "password" ? "password" : "profile";
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"profile" | "password">(initialTab);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<UpdateProfileRequest>({
    fullName: "",
    phone: "",
  });
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");

  useEffect(() => {
    const loadUser = async () => {
      const token = getAccessToken();
      if (!token) {
        navigate("/auth");
        return;
      }

      try {
        setLoading(true);
        const response = await authApi.getCurrentUser(token);

        if (response.code === 1000 && response.result) {
          setUser(response.result);
          setEditData({
            fullName: response.result.fullName,
            phone: response.result.phone,
          });
        } else {
          setError(t("profile.loadError"));
          navigate("/auth");
        }
      } catch (err) {
        setError(t("profile.connError"));
        console.error("Error loading user:", err);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [navigate, t]);

  useEffect(() => {
    setActiveTab(searchParams.get("tab") === "password" ? "password" : "profile");
  }, [searchParams]);

  const handleTabChange = (tab: "profile" | "password") => {
    setActiveTab(tab);
    setSearchParams(tab === "password" ? { tab: "password" } : {});
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    const token = getAccessToken();
    if (!token) {
      setError(t("profile.loginRequired"));
      return;
    }

    setUpdateLoading(true);
    try {
      const response = await authApi.updateProfile(token, editData);

      if (response.code === 1000 && response.result) {
        setUser(response.result);
        setUpdateMessage(t("profile.updateSuccess"));
        setIsEditing(false);
        setTimeout(() => setUpdateMessage(""), 3000);
      } else {
        setError(t("profile.updateError"));
      }
    } catch (err) {
      setError(t("profile.connError"));
      console.error("Error updating profile:", err);
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleLogout = async () => {
    const token = getAccessToken();
    if (token) {
      try {
        await authApi.logout(token);
      } catch (err) {
        console.error("Error logging out:", err);
      }
    }
    clearAuthData();
    navigate("/auth");
  };

  if (loading) {
    return (
      <div className="profile-page">
        <Header />
        <div className="profile-container">
          <div className="profile-empty-state">
            <p>{t("common.loading")}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user && activeTab !== "password") {
    return (
      <div className="profile-page">
        <Header />
        <div className="profile-container">
          <div className="profile-empty-state">
            <p className="profile-empty-state__error">{t("profile.loadError")}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <Header />
      <header className="profile-header">
        <button onClick={() => navigate("/")} className="back-button">
          <ChevronLeft size={24} />
        </button>
        <h1>{t("profile.pageTitle")}</h1>
        <div />
      </header>

      <div className="profile-container">
        {error && activeTab !== "password" && <div className="error-message">{error}</div>}

        <div className="profile-tabs">
          <button
            className={`tab ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => handleTabChange("profile")}
          >
            {t("profile.infoTab")}
          </button>
          <button
            className={`tab ${activeTab === "password" ? "active" : ""}`}
            onClick={() => handleTabChange("password")}
          >
            {t("profile.passwordTab")}
          </button>
        </div>

        {activeTab === "profile" && user && (
          <div className="profile-section">
            <div className="profile-card">
              {!isEditing ? (
                <>
                  <div className="profile-info">
                    <div className="info-item">
                      <label>{t("auth.email")}</label>
                      <p>{user.email}</p>
                    </div>
                    <div className="info-item">
                      <label>{t("auth.firstName")}</label>
                      <p>{user.fullName || t("profile.notUpdated")}</p>
                    </div>
                    <div className="info-item">
                      <label>{t("auth.phone")}</label>
                      <p>{user.phone || t("profile.notUpdated")}</p>
                    </div>
                    <div className="info-item">
                      <label>{t("auth.verify") || "Verification"}</label>
                      <p>{user.verified ? `✓ ${t("profile.verified")}` : `✗ ${t("profile.notVerified")}`}</p>
                    </div>
                    <div className="info-item">
                      <label>{t("profile.createdAt")}</label>
                      <p>{new Date(user.createdAt).toLocaleDateString(i18n.language === "vi" ? "vi-VN" : "en-US")}</p>
                    </div>
                    {user.roles && user.roles.length > 0 && (
                      <div className="info-item">
                        <label>{t("profile.roles")}</label>
                        <p>{user.roles.join(", ")}</p>
                      </div>
                    )}
                  </div>
                  <button onClick={() => setIsEditing(true)} className="edit-button">
                    {t("profile.editInfo")}
                  </button>
                </>
              ) : (
                <form onSubmit={handleUpdateProfile} className="edit-form">
                  <div className="form-group">
                    <label>{t("auth.email")}</label>
                    <input type="email" value={user.email} disabled className="profile-input-disabled" />
                    <small>{t("profile.emailCantChange")}</small>
                  </div>

                  <div className="form-group">
                    <label>{t("auth.firstName")}</label>
                    <input
                      type="text"
                      value={editData.fullName || ""}
                      onChange={(e) => setEditData({ ...editData, fullName: e.target.value })}
                      placeholder={t("profile.namePlaceholder")}
                    />
                  </div>

                  <div className="form-group">
                    <label>{t("auth.phone")}</label>
                    <input
                      type="tel"
                      value={editData.phone || ""}
                      onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                      placeholder={t("profile.phonePlaceholder")}
                    />
                  </div>

                  {updateMessage && <div className="success-message">{updateMessage}</div>}

                  <div className="button-group">
                    <button type="submit" className="submit-btn" disabled={updateLoading}>
                      {updateLoading ? t("profile.saving") : t("common.saveChanges")}
                    </button>
                    <button type="button" className="cancel-btn" onClick={() => setIsEditing(false)}>
                      {t("common.cancel")}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {activeTab === "password" && (
          <div className="profile-section">
            <div className="profile-card">
              <ChangePasswordForm
                onSuccess={() => {
                  setUpdateMessage(t("profile.updateSuccess"));
                  setTimeout(() => setUpdateMessage(""), 3000);
                }}
              />
            </div>
          </div>
        )}

        <div className="profile-footer">
          <button onClick={handleLogout} className="logout-btn">
            {t("header.logout")}
          </button>
        </div>
      </div>
    </div>
  );
};
