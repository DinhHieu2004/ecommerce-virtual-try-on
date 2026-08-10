import { useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Header } from "../../features/header/Header";
import { Button } from "../../shared/ui/Button";
import "./OrderSuccessPage.css";

export const OrderSuccessPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isPayment = searchParams.get("type") === "payment";
  const orderIds = useMemo(() => {
    const values = searchParams.get("orderIds") || searchParams.get("orderId") || "";
    return values.split(",").map((value) => value.trim()).filter(Boolean);
  }, [searchParams]);

  return (
    <div className="order-success-page">
      <Header />
      <main className="order-success-shell">
        <section className="order-success-card" aria-live="polite">
          <div className="order-success-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="m5 12.5 4.25 4.25L19.5 6.5" />
            </svg>
          </div>
          <span className="order-success-kicker">
            {t(isPayment ? "checkoutSuccess.paymentKicker" : "checkoutSuccess.codKicker")}
          </span>
          <h1>{t(isPayment ? "checkoutSuccess.paymentTitle" : "checkoutSuccess.codTitle")}</h1>
          <p className="order-success-copy">
            {t(isPayment ? "checkoutSuccess.paymentDescription" : "checkoutSuccess.codDescription")}
          </p>
          <div className="order-success-status">
            <span className="order-success-status-dot" />
            {t(isPayment ? "checkoutSuccess.paidStatus" : "checkoutSuccess.confirmedStatus")}
          </div>
          {orderIds.length > 0 && (
            <div className="order-success-orders">
              <span>{t(orderIds.length > 1 ? "checkoutSuccess.orderIds" : "checkoutSuccess.orderId")}</span>
              <div>
                {orderIds.map((orderId) => <code key={orderId}>{orderId}</code>)}
              </div>
            </div>
          )}
          <div className="order-success-actions">
            <Button variant="primary" size="lg" onClick={() => navigate("/orders", { replace: true })}>
              {t("checkoutSuccess.viewOrders")}
            </Button>
            <Button variant="outline" size="lg" onClick={() => navigate("/", { replace: true })}>
              {t("checkoutSuccess.continueShopping")}
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
};
