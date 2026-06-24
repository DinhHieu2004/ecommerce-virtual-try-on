import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { User, LogOut, Settings, Package } from "lucide-react";
import { clearAuthData, getAccessToken } from "../api/authApi";
import "./UserMenu.css";

interface UserMenuProps {
  userName?: string;
  onLogout?: () => void;
}

export const UserMenu = ({ userName, onLogout }: UserMenuProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    clearAuthData();
    setIsOpen(false);
    if (onLogout) {
      onLogout();
    }
    navigate("/auth");
  };

  const handleProfileClick = () => {
    navigate("/profile");
    setIsOpen(false);
  };

  const handleOrdersClick = () => {
    navigate("/orders");
    setIsOpen(false);
  };

  if (!getAccessToken()) {
    return null;
  }

  return (
    <div className="user-menu" ref={menuRef}>
      <button className="user-menu-trigger" onClick={() => setIsOpen(!isOpen)}>
        <div className="user-avatar">
          {userName ? userName.charAt(0).toUpperCase() : "U"}
        </div>
      </button>

      {isOpen && (
        <div className="user-menu-dropdown">
          <div className="user-menu-header">
            <p className="user-name">{userName || "User"}</p>
          </div>

          <div className="user-menu-divider" />

          <button className="user-menu-item" onClick={handleProfileClick}>
            <User size={16} />
            <span>{t("user.menuProfile")}</span>
          </button>

          <button className="user-menu-item" onClick={handleOrdersClick}>
            <Package size={16} />
            <span>{t("user.menuOrders")}</span>
          </button>

          <button
            className="user-menu-item"
            onClick={() => {
              navigate("/auth?mode=password");
              setIsOpen(false);
            }}
          >
            <Settings size={16} />
            <span>{t("user.menuPassword")}</span>
          </button>

          <div className="user-menu-divider" />

          <button className="user-menu-item logout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>{t("user.menuLogout")}</span>
          </button>
        </div>
      )}
    </div>
  );
};
