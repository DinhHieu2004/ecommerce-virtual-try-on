import { useNavigate } from "react-router-dom";
import { useSellerPortal } from "../../context/SellerPortalContext";
import "./DashboardHomePage.css";

export function DashboardHomePage() {
  const navigate = useNavigate();
  const { shop } = useSellerPortal();

  const createdDate = shop?.createdAt
    ? new Date(shop.createdAt).toLocaleDateString("vi-VN")
    : "--";

  return (
    <div className="seller-home">
      <section className="seller-home-hero">
        <div>
          <p className="section-kicker">Seller Dashboard</p>
          <h1>{shop?.name ?? "Shop cua ban"} da san sang van hanh.</h1>
          <p>
            Seller flow da duoc khoi tao theo dung spec: login xong, frontend tu kiem tra shop
            trong vendor-service va dieu huong vao dashboard nay.
          </p>
        </div>

        <div className="hero-actions">
          <button onClick={() => navigate("/products")}>Quan ly san pham</button>
          <button className="ghost" onClick={() => navigate("/shop")}>
            Xem thong tin shop
          </button>
        </div>
      </section>

      <section className="seller-home-grid">
        <article className="overview-card accent">
          <span>Trang thai shop</span>
          <strong>{shop?.status ?? "ACTIVE"}</strong>
          <p>Du lieu nay lay truc tiep tu vendor-service cua nguoi ban.</p>
        </article>
        <article className="overview-card">
          <span>Ma shop</span>
          <strong>{shop?.shopId ?? "--"}</strong>
          <p>Shop ID se duoc frontend dung de goi cac API seller tiep theo.</p>
        </article>
        <article className="overview-card">
          <span>Ngay tao</span>
          <strong>{createdDate}</strong>
          <p>Ngay bat dau seller workspace cua tai khoan hien tai.</p>
        </article>
      </section>

      <section className="next-step-panel">
        <div>
          <p className="section-kicker">Buoc dau da xong</p>
          <h2>Nhung luong da hoat dong</h2>
        </div>
        <div className="next-step-list">
          <div>
            <strong>Login</strong>
            <p>Dung lai API dang nhap hien co tu identity service.</p>
          </div>
          <div>
            <strong>Check shop</strong>
            <p>Frontend tu goi vendor-service qua endpoint `my-shop`.</p>
          </div>
          <div>
            <strong>Danh sach san pham</strong>
            <p>Trang san pham da goi API theo `shopId` trong product-service.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
