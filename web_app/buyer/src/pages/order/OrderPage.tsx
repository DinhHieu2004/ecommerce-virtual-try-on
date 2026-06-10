import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Header } from "../../features/header/Header";
import { Button } from "../../shared/ui/Button";
import { cartApi } from "../../features/cart/api/cartApi";
import { getAccessToken } from "../../features/auth/api/authApi";
import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import { orderApi } from "../../features/order/api/orderApi";
import {
  clearOrderDraft,
  getOrderDraft,
  saveOrderDraft,
} from "../../features/order/utils/orderDraft";
import type {
  AddressResponse,
  ApiResponse,
  CreateOrderRequest,
  OrderDraft,
  OrderDraftItem,
} from "../../features/order/types";
import "./OrderPage.css";

interface OrderPreviewItemResponse {
  productId: string;
  productName: string;
  productImage: string;
  shopId: string;
  shopName?: string;
  skuCode: string;
  variantId: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  discountAmount: number;
  finalPrice: number;
}

interface OrderPreviewGroupResponse {
  shopId: string;
  shopName?: string;
  totalAmount: number;
  totalDiscount: number;
  itemDiscountAmount?: number;
  orderLevelDiscountAmount?: number;
  totalPrice: number;
  items: OrderPreviewItemResponse[];
}

interface OrderPreviewResponse {
  totalAmount: number;
  totalDiscount: number;
  itemDiscountAmount?: number;
  orderLevelDiscountAmount?: number;
  totalPrice: number;
  groups: OrderPreviewGroupResponse[];
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(value);

const buildAddressLabel = (address: AddressResponse) =>
  [address.detail, address.ward, address.district, address.city]
    .filter(Boolean)
    .join(", ");

const buildCreateOrderRequest = (
  draft: OrderDraft,
  selectedAddress: AddressResponse,
  paymentMethod: "COD" | "VNPAY",
  voucherCode: string
): CreateOrderRequest => ({
  items: draft.items.map((item) => ({
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    shopId: item.shopId,
    productName: item.productName,
    productImage: item.imageUrl,
    skuCode: item.skuCode,
  })),
  receiverInfo: {
    receiverName: selectedAddress.receiverName,
    phone: selectedAddress.phone,
    detail: selectedAddress.detail,
    ward: selectedAddress.ward,
    district: selectedAddress.district,
    city: selectedAddress.city,
  },
  paymentMethod,
  returnUrl: `${window.location.origin}/orders`,
  cancelUrl: `${window.location.origin}/orders`,
  voucherCode: voucherCode.trim() || undefined,
});

const buildPreviewRequest = (draft: OrderDraft, voucherCode: string): CreateOrderRequest => ({
  items: draft.items.map((item) => ({
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity,
    shopId: item.shopId,
    productName: item.productName,
    productImage: item.imageUrl,
    skuCode: item.skuCode,
  })),
  receiverInfo: {
    receiverName: "",
    phone: "",
    detail: "",
    ward: "",
    district: "",
    city: "",
  },
  voucherCode: voucherCode.trim() || undefined,
});

export const OrderPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [draft, setDraft] = useState<OrderDraft | null>(null);
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "VNPAY">("COD");
  const [voucherCode, setVoucherCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState<OrderPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const stateDraft = (location.state as { draft?: OrderDraft } | null)?.draft;
    const storedDraft = getOrderDraft();
    const nextDraft = stateDraft || storedDraft;

    if (stateDraft) {
      saveOrderDraft(stateDraft);
    }

    setDraft(nextDraft || null);
  }, [location.state]);

  useEffect(() => {
    const loadAddresses = async () => {
      if (!draft) {
        setLoading(false);
        return;
      }

      const token = getAccessToken();
      if (!token) {
        setError("Please sign in before placing an order.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await orderApi.getMyAddresses();
        setAddresses(data);

        const defaultAddress = data.find((item) => item.isDefault) || data[0];
        if (defaultAddress) {
          setSelectedAddressId(defaultAddress.id);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load shipping addresses."
        );
      } finally {
        setLoading(false);
      }
    };

    loadAddresses();
  }, [draft]);

  useEffect(() => {
    const loadPreview = async () => {
      if (!draft || draft.items.length === 0) {
        setPreview(null);
        setPreviewError(null);
        return;
      }

      const token = getAccessToken();
      if (!token) {
        setPreview(null);
        setPreviewError(null);
        return;
      }

      try {
        setPreviewLoading(true);
        setPreviewError(null);
        const response = await httpClient.post<ApiResponse<OrderPreviewResponse>>(
          API.ORDER.PREVIEW,
          buildPreviewRequest(draft, voucherCode)
        );

        if (response.data.code !== 1000 || !response.data.result) {
          throw new Error(response.data.message || "Failed to preview order");
        }

        setPreview(response.data.result);
      } catch (err) {
        console.error("Failed to preview order:", err);
        setPreviewError(err instanceof Error ? err.message : "Failed to preview order.");
        setPreview(null);
      } finally {
        setPreviewLoading(false);
      }
    };

    loadPreview();
  }, [draft, voucherCode]);

  const totalItems = useMemo(
    () => draft?.items.reduce((sum, item) => sum + item.quantity, 0) || 0,
    [draft]
  );

  const fallbackSubtotal = useMemo(
    () => draft?.items.reduce((sum, item) => sum + item.price * item.quantity, 0) || 0,
    [draft]
  );

  const selectedAddress = useMemo(
    () => addresses.find((item) => item.id === selectedAddressId) || null,
    [addresses, selectedAddressId]
  );

  const previewItems = useMemo(() => {
    return preview?.groups.flatMap((group) => group.items) || [];
  }, [preview]);

  const totalAmount = preview?.totalAmount ?? fallbackSubtotal;
  const totalDiscount = preview?.totalDiscount ?? 0;
  const totalPrice = preview?.totalPrice ?? fallbackSubtotal;

  const findPreviewItem = (draftItem: OrderDraftItem) =>
    previewItems.find(
      (item) =>
        item.productId === draftItem.productId &&
        item.variantId === draftItem.variantId &&
        item.quantity === draftItem.quantity
    );

  const handleBack = () => {
    if (draft?.source === "cart") {
      navigate("/cart");
      return;
    }

    navigate(-1);
  };

  const cleanupCartAfterSuccess = async (items: OrderDraftItem[]) => {
    await Promise.all(
      items.map((item) =>
        cartApi.removeItemFromCart({
          productId: item.productId,
          variantId: item.variantId,
        })
      )
    );
  };

  const handleConfirmOrder = async () => {
    if (!draft || draft.items.length === 0) {
      setError("Your order does not contain any items.");
      return;
    }

    if (!selectedAddress) {
      setError("Please choose a shipping address.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await orderApi.createOrder(
        buildCreateOrderRequest(draft, selectedAddress, paymentMethod, voucherCode)
      );

      if (draft.source === "cart") {
        try {
          await cleanupCartAfterSuccess(draft.items);
        } catch {
        }
      }

      clearOrderDraft();
      const paymentUrls = response
        .map((item) => item.paymentUrl)
        .filter((url): url is string => Boolean(url));
      const primaryPaymentUrl = paymentUrls.length === 1 ? paymentUrls[0] : null;
      setSuccessMessage(
        paymentMethod === "VNPAY"
          ? response.length === 1
            ? "Order created successfully. Redirecting to VNPAY..."
            : "Order created successfully. Multiple shop orders were created, so you can pay each order from the order list."
          : `Order created successfully. ${response.length} order group(s) have been confirmed and will move to shipping.`
      );
      setDraft(null);
      setPreview(null);

      if (primaryPaymentUrl) {
        window.location.href = primaryPaymentUrl;
      } else if (paymentMethod === "VNPAY") {
        navigate("/orders", {
          replace: true,
          state: {
            message:
              "Multiple shop orders were created. Open the order list to pay each pending order.",
          },
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create order.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="order-page">
        <Header />
        <div className="order-shell">
          <div className="order-loading">Loading your order information...</div>
        </div>
      </div>
    );
  }

  if (!draft || draft.items.length === 0) {
    return (
      <div className="order-page">
        <Header />
        <div className="order-shell">
          {successMessage && <div className="order-message success">{successMessage}</div>}
          <div className="order-empty">
            <h2>No order data available</h2>
            <p>Start from a product page or your cart to create a new order draft.</p>
            <Button className="order-secondary-btn" onClick={() => navigate("/")}>
              Back to home
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="order-page">
      <Header />
      <div className="order-shell">
        <section className="order-hero">
          <div className="order-hero-card">
            <div className="order-badge">Order workspace</div>
            <h1 className="order-hero-title">
              Review the last details
              <span>before the order is locked in.</span>
            </h1>
            <p className="order-hero-copy">
              This screen combines your shipping address, payment choice, and item
              overview in one place. Promotion totals are now previewed directly
              from the order service before you confirm.
            </p>
            <div className="order-hero-points">
              <div className="order-hero-point">
                <strong>{draft.source === "cart" ? "Cart checkout" : "Buy now"}</strong>
                <p>Prepared from your current shopping flow without losing item details.</p>
              </div>
              <div className="order-hero-point">
                <strong>{totalItems} item(s)</strong>
                <p>Grouped and submitted with full product, SKU, and shop information.</p>
              </div>
              <div className="order-hero-point">
                <strong>{previewLoading ? "Refreshing" : formatCurrency(totalPrice)}</strong>
                <p>Final charge reflects the latest promotion calculation from backend preview.</p>
              </div>
            </div>
          </div>

          <aside className="order-hero-aside">
            <div>
              <h2>Ready for delivery</h2>
              <p>
                The gateway call uses your authenticated session and sends the same
                receiver data structure expected by the order service.
              </p>
            </div>
            <div className="order-highlight">
              <div className="order-highlight-row">
                <span>Draft source</span>
                <span>{draft.source === "cart" ? "Shopping cart" : "Product detail"}</span>
              </div>
              <div className="order-highlight-row">
                <span>Promotion savings</span>
                <span>{formatCurrency(totalDiscount)}</span>
              </div>
              <div className="order-highlight-row">
                <span>Estimated charge</span>
                <span>{formatCurrency(totalPrice)}</span>
              </div>
            </div>
          </aside>
        </section>

        {error && <div className="order-message error">{error}</div>}
        {previewError && <div className="order-message error">{previewError}</div>}
        {successMessage && <div className="order-message success">{successMessage}</div>}

        <div className="order-layout">
          <main className="order-main">
            <section className="order-panel">
              <div className="order-panel-header">
                <div>
                  <h3>Shipping address</h3>
                  <p>Select one of the saved addresses returned by `myAddress`.</p>
                </div>
                {selectedAddress && <span className="order-pill">Selected</span>}
              </div>

              {addresses.length === 0 ? (
                <div className="order-note">
                  No saved address found. Add an address in your profile before confirming
                  the order.
                </div>
              ) : (
                <div className="order-address-list">
                  {addresses.map((address) => (
                    <div
                      key={address.id}
                      className={`order-address-card ${
                        selectedAddressId === address.id ? "selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === address.id}
                        onChange={() => setSelectedAddressId(address.id)}
                      />
                      <label
                        className="order-address-content"
                        onClick={() => setSelectedAddressId(address.id)}
                      >
                        <div className="order-address-top">
                          <strong>{address.receiverName}</strong>
                          {address.isDefault && <span className="order-pill">Default</span>}
                        </div>
                        <p className="order-address-text">
                          {address.phone}
                          <br />
                          {buildAddressLabel(address)}
                        </p>
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="order-panel">
              <div className="order-panel-header">
                <div>
                  <h3>Voucher</h3>
                  <p>Nhập mã voucher nếu bạn muốn áp dụng giảm giá đơn hàng.</p>
                </div>
              </div>

              <label className="order-voucher-input">
                <span style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>Voucher code</span>
                <input
                  value={voucherCode}
                  onChange={(event) => setVoucherCode(event.target.value)}
                  placeholder="VD: TET2026"
                />
              </label>
            </section>

            <section className="order-panel">
              <div className="order-panel-header">
                <div>
                  <h3>Payment method</h3>
                  <p>
                    Online payment uses VNPAY and follows the orchestration flow.
                  </p>
                </div>
              </div>

              <div className="order-payment-list">
                <div
                  className={`order-payment-card ${
                    paymentMethod === "COD" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                  />
                  <label className="order-payment-content" onClick={() => setPaymentMethod("COD")}>
                    <div className="order-payment-title">
                      <strong>Cash on delivery</strong>
                      <span className="order-payment-tag">Available now</span>
                    </div>
                    <p className="order-payment-text">
                      Confirm the order now and collect payment when the package arrives.
                    </p>
                  </label>
                </div>

                <div
                  className={`order-payment-card ${
                    paymentMethod === "VNPAY" ? "selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "VNPAY"}
                    onChange={() => setPaymentMethod("VNPAY")}
                  />
                  <label
                    className="order-payment-content"
                    onClick={() => setPaymentMethod("VNPAY")}
                  >
                    <div className="order-payment-title">
                      <strong>Online payment</strong>
                      <span className="order-payment-tag">VNPAY</span>
                    </div>
                    <p className="order-payment-text">
                      This option sends the checkout through the payment service and then
                      redirects you to VNPAY.
                    </p>
                  </label>
                </div>
              </div>
            </section>

            <section className="order-panel">
              <div className="order-panel-header">
                <div>
                  <h3>Order items</h3>
                  <p>
                    Every line now reflects the latest promotion preview from the order
                    service before confirmation.
                  </p>
                </div>
                {previewLoading ? <span className="order-pill">Refreshing prices</span> : null}
              </div>

              <div className="order-item-list">
                {draft.items.map((item) => {
                  const pricedItem = findPreviewItem(item);
                  const baseSubtotal = item.price * item.quantity;
                  const finalPrice = pricedItem?.finalPrice ?? baseSubtotal;
                  const discountAmount = pricedItem?.discountAmount ?? 0;
                  const unitPrice = pricedItem?.unitPrice ?? item.price;
                  const hasDiscount = discountAmount > 0;

                  return (
                    <article
                      key={`${item.productId}-${item.variantId}`}
                      className="order-item-card"
                    >
                      <img
                        className="order-item-image"
                        src={item.imageUrl}
                        alt={item.productName}
                      />
                      <div className="order-item-info">
                        <h4>{item.productName}</h4>
                        <div className="order-meta">
                          <span>SKU: {item.skuCode || item.variantId}</span>
                          <span>Shop ID: {item.shopId}</span>
                          <span>Quantity: {item.quantity}</span>
                        </div>
                        {hasDiscount ? (
                          <div
                            style={{
                              marginTop: "10px",
                              fontSize: "13px",
                              fontWeight: 600,
                              color: "#b91c1c",
                            }}
                          >
                            Saved {formatCurrency(discountAmount)} on this item
                          </div>
                        ) : null}
                      </div>
                      <div className="order-item-price">
                        <span>{formatCurrency(unitPrice)} each</span>
                        {hasDiscount ? (
                          <div style={{ display: "grid", gap: "4px" }}>
                            <span
                              style={{
                                fontSize: "13px",
                                color: "#9ca3af",
                                textDecoration: "line-through",
                              }}
                            >
                              {formatCurrency(baseSubtotal)}
                            </span>
                            <strong>{formatCurrency(finalPrice)}</strong>
                          </div>
                        ) : (
                          <strong>{formatCurrency(finalPrice)}</strong>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </main>

          <aside className="order-summary">
            <h3>Payment summary</h3>

            <div className="order-summary-block">
              <div className="order-summary-row">
                <span>Items</span>
                <strong>{totalItems}</strong>
              </div>
              <div className="order-summary-row">
                <span>Subtotal</span>
                <strong>{formatCurrency(totalAmount)}</strong>
              </div>
              <div className="order-summary-row">
                <span>Promotion savings</span>
                <strong style={{ color: "#b91c1c" }}>-{formatCurrency(totalDiscount)}</strong>
              </div>
              <div className="order-summary-row">
                <span>Shipping</span>
                <strong>Calculated later</strong>
              </div>
            </div>

            <div className="order-summary-block">
              <div className="order-summary-row">
                <span>Deliver to</span>
                <strong>{selectedAddress ? selectedAddress.receiverName : "Choose address"}</strong>
              </div>
              <div className="order-summary-row">
                <span>Method</span>
                <strong>{paymentMethod === "COD" ? "COD" : "Online (VNPAY)"}</strong>
              </div>
              <div className="order-summary-total">
                <div>
                  <span>Total to confirm</span>
                  <strong>{formatCurrency(totalPrice)}</strong>
                </div>
              </div>
            </div>

            {paymentMethod === "VNPAY" && (
              <div className="order-note">
                After confirmation you will be redirected to the VNPAY payment page.
              </div>
            )}

            <div className="order-actions">
              <Button
                className="order-primary-btn"
                onClick={handleConfirmOrder}
                disabled={submitting || addresses.length === 0}
              >
                {submitting ? "Submitting order..." : "Confirm order"}
              </Button>
              <Button className="order-secondary-btn" onClick={handleBack} disabled={submitting}>
                Back
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
