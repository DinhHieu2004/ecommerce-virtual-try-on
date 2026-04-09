import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  const navigate = useNavigate();
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");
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
          setError("Không thể tải thông tin user");
          navigate("/auth");
        }
      } catch (err) {
        setError("Lỗi kết nối");
        console.error("Error loading user:", err);
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [navigate]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const token = getAccessToken();
    if (!token) {
      setError("Bạn cần đăng nhập");
      return;
    }

    setUpdateLoading(true);
    try {
      const response = await authApi.updateProfile(token, editData);

      if (response.code === 1000 && response.result) {
        setUser(response.result);
        setUpdateMessage("Cập nhật profile thành công!");
        setIsEditing(false);
        setTimeout(() => setUpdateMessage(""), 3000);
      } else {
        setError("Không thể cập nhật profile");
      }
    } catch (err) {
      setError("Lỗi kết nối");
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
      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <Header />
        <div className="profile-container">
          <div style={{ textAlign: "center", padding: "40px" }}>
            <p>Đang tải...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <Header />
        <div className="profile-container">
          <div style={{ textAlign: "center", padding: "40px" }}>
            <p style={{ color: "#c33" }}>Không thể tải thông tin user</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page" style={{ minHeight: "100vh" }}>
      <Header />
      {/* Header */}
      <header className="profile-header">
        <button
          onClick={() => navigate("/")}
          className="back-button"
        >
          <ChevronLeft size={24} />
        </button>
        <h1>Hồ sơ cá nhân</h1>
        <div />
      </header>

      <div className="profile-container">
        {error && <div className="error-message">{error}</div>}

        {/* Tabs */}
        <div className="profile-tabs">
          <button
            className={`tab ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => setActiveTab("profile")}
          >
            Thông tin Profile
          </button>
          <button
            className={`tab ${activeTab === "password" ? "active" : ""}`}
            onClick={() => setActiveTab("password")}
          >
            Đổi mật khẩu
          </button>
        </div>

        {/* Profile Tab */}
        {activeTab === "profile" && (
          <div className="profile-section">
            <div className="profile-card">
              {!isEditing ? (
                <>
                  <div className="profile-info">
                    <div className="info-item">
                      <label>Email</label>
                      <p>{user.email}</p>
                    </div>
                    <div className="info-item">
                      <label>Tên</label>
                      <p>{user.fullName || "Chưa cập nhật"}</p>
                    </div>
                    <div className="info-item">
                      <label>Số điện thoại</label>
                      <p>{user.phone || "Chưa cập nhật"}</p>
                    </div>
                    <div className="info-item">
                      <label>Xác minh</label>
                      <p>{user.verified ? "✓ Đã xác minh" : "✗ Chưa xác minh"}</p>
                    </div>
                    <div className="info-item">
                      <label>Ngày tạo</label>
                      <p>{new Date(user.createdAt).toLocaleDateString("vi-VN")}</p>
                    </div>
                    {user.roles && user.roles.length > 0 && (
                      <div className="info-item">
                        <label>Vai trò</label>
                        <p>{user.roles.join(", ")}</p>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="edit-button"
                  >
                    Chỉnh sửa thông tin
                  </button>
                </>
              ) : (
                <form onSubmit={handleUpdateProfile} className="edit-form">
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={user.email}
                      disabled
                      style={{ opacity: 0.6 }}
                    />
                    <small>Email không thể thay đổi</small>
                  </div>

                  <div className="form-group">
                    <label>Tên</label>
                    <input
                      type="text"
                      value={editData.fullName || ""}
                      onChange={(e) =>
                        setEditData({ ...editData, fullName: e.target.value })
                      }
                      placeholder="Nhập tên của bạn"
                    />
                  </div>

                  <div className="form-group">
                    <label>Số điện thoại</label>
                    <input
                      type="tel"
                      value={editData.phone || ""}
                      onChange={(e) =>
                        setEditData({ ...editData, phone: e.target.value })
                      }
                      placeholder="Nhập số điện thoại"
                    />
                  </div>

                  {updateMessage && (
                    <div className="success-message">{updateMessage}</div>
                  )}

                  <div className="button-group">
                    <button
                      type="submit"
                      className="submit-btn"
                      disabled={updateLoading}
                    >
                      {updateLoading ? "Đang lưu..." : "Lưu thay đổi"}
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => setIsEditing(false)}
                    >
                      Huỷ
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Password Tab */}
        {activeTab === "password" && (
          <div className="profile-section">
            <div className="profile-card">
              <ChangePasswordForm
                onSuccess={() => {
                  setUpdateMessage("Mật khẩu đã được thay đổi!");
                  setTimeout(() => setUpdateMessage(""), 3000);
                }}
              />
            </div>
          </div>
        )}

        {/* Logout Button */}
        <div className="profile-footer">
          <button onClick={handleLogout} className="logout-btn">
            Đăng xuất
          </button>
        </div>
      </div>
    </div>
  );
};


