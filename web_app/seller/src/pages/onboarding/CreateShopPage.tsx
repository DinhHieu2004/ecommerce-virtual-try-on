import { useState } from "react";
import { useSellerPortal } from "../../context/SellerPortalContext";
import "./CreateShopPage.css";

export function CreateShopPage() {
  const { createShop, logout } = useSellerPortal();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await createShop({ name, description });
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Khong the tao shop luc nay.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="create-shop-shell">
      <section className="create-shop-copy">
        <p className="section-kicker">Seller Onboarding</p>
        <h1>Tai khoan nay chua co shop. Tao shop de vao dashboard.</h1>
        <p>
          Day la nhanh `chua co shop` trong spec. Sau khi tao shop thanh cong, seller app se tu
          chuyen sang khu vuc dashboard.
        </p>
        <button className="secondary-action" onClick={logout}>
          Dang xuat
        </button>
      </section>

      <section className="create-shop-card">
        <div className="card-heading">
          <h2>Tao shop moi</h2>
          <p>Thong tin co ban cho buoc khoi tao seller center.</p>
        </div>

        <form className="create-shop-form" onSubmit={handleSubmit}>
          <label>
            <span>Ten shop</span>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Vi du: HOOD Fashion House"
              required
            />
          </label>

          <label>
            <span>Mo ta ngan</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Gioi thieu ngan ve shop, nganh hang hoac phong cach."
              rows={5}
            />
          </label>

          {error ? <p className="form-error">{error}</p> : null}

          <button type="submit" className="primary-action" disabled={submitting}>
            {submitting ? "Dang tao shop..." : "Tao shop va vao dashboard"}
          </button>
        </form>
      </section>
    </div>
  );
}
