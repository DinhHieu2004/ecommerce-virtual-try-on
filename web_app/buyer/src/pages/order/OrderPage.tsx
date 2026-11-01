import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  AddressRequest,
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
  siteWideDiscountAmount?: number;
  voucherDiscountAmount?: number;
  totalPrice: number;
  items: OrderPreviewItemResponse[];
}

interface OrderPreviewResponse {
  totalAmount: number;
  totalDiscount: number;
  itemDiscountAmount?: number;
  orderLevelDiscountAmount?: number;
  siteWideDiscountAmount?: number;
  voucherDiscountAmount?: number;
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

const emptyAddressForm: AddressRequest = {
  receiverName: "",
  phone: "",
  detail: "",
  ward: "",
  district: "",
  city: "",
  isDefault: true,
};

const buildCreateOrderRequest = (
  draft: OrderDraft,
  selectedAddress: AddressResponse,
  paymentMethod: "COD" | "VNPAY",
  voucherCode: string,
  idempotencyKey: string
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
  idempotencyKey,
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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const checkoutIdempotencyKey = useRef(crypto.randomUUID());
  const [draft, setDraft] = useState<OrderDraft | null>(null);
  const [addresses, setAddresses] = useState<AddressResponse[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState<AddressRequest>(emptyAddressForm);
  const [savingAddress, setSavingAddress] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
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
        setError(t("order.errorSignIn"));
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        const data = await orderApi.getMyAddresses();
        setAddresses(data);
        setShowAddressForm(data.length === 0);

        const defaultAddress = data.find((item) => item.isDefault) || data[0];
        if (defaultAddress) {
          setSelectedAddressId(defaultAddress.id);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t("order.errorLoadAddress")
        );
      } finally {
        setLoading(false);
      }
    };

    loadAddresses();
  }, [draft, t]);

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
          throw new Error(response.data.message || t("order.errorPreview"));
        }

        setPreview(response.data.result);
      } catch (err) {
        console.error("Failed to preview order:", err);
        setPreviewError(err instanceof Error ? err.message : t("order.errorPreview"));
        setPreview(null);
      } finally {
        setPreviewLoading(false);
      }
    };

    loadPreview();
  }, [draft, voucherCode, t]);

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
  const shopPromotionDiscount = preview?.itemDiscountAmount ?? 0;
  const siteWideDiscount = preview?.siteWideDiscountAmount ?? 0;
  const voucherDiscount = preview?.voucherDiscountAmount ?? 0;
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
      setError(t("order.errorNoItems"));
      return;
    }

    if (!selectedAddress) {
      setError(t("order.errorNoAddress"));
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await orderApi.createOrder(
        buildCreateOrderRequest(
          draft,
          selectedAddress,
          paymentMethod,
          voucherCode,
          checkoutIdempotencyKey.current
        )
      );

      if (draft.source === "cart") {
        try {
          await cleanupCartAfterSuccess(draft.items);
        } catch (cleanupError) {
          console.warn("Order created but cart cleanup failed:", cleanupError);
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
            ? t("order.successVnpay")
            : t("order.successMultipleVnpay")
          : t("order.successCod", { count: response.length })
      );
      setDraft(null);
      setPreview(null);

      if (primaryPaymentUrl) {
        window.location.href = primaryPaymentUrl;
      } else if (paymentMethod === "VNPAY") {
        navigate("/orders", {
          replace: true,
          state: {
            message: t("order.successMultipleDesc"),
          },
        });
      } else {
        const successParams = new URLSearchParams({
          type: "cod",
          orderIds: response.map((item) => item.orderId).join(","),
        });
        navigate(`/order/success?${successParams.toString()}`, { replace: true });
      }
    } catch (err) {
      if (axios.isAxiosError<ApiResponse<unknown>>(err) && err.response) {
        checkoutIdempotencyKey.current = crypto.randomUUID();
        setError(err.response.data?.message || err.message || t("order.errorCreate"));
      } else {
        setError(err instanceof Error ? err.message : t("order.errorCreate"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedAddress = Object.fromEntries(
      Object.entries(addressForm).map(([key, value]) => [
        key,
        typeof value === "string" ? value.trim() : value,
      ])
    ) as unknown as AddressRequest;

    if (
      !normalizedAddress.receiverName ||
      !normalizedAddress.phone ||
      !normalizedAddress.detail ||
      !normalizedAddress.ward ||
      !normalizedAddress.district ||
      !normalizedAddress.city
    ) {
      setAddressError(t("order.addressRequired"));
      return;
    }

    try {
      setSavingAddress(true);
      setAddressError(null);
      const createdAddress = await orderApi.createAddress(normalizedAddress);
      setAddresses((current) => [
        createdAddress,
        ...current.map((address) =>
          createdAddress.isDefault ? { ...address, isDefault: false } : address
        ),
      ]);
      setSelectedAddressId(createdAddress.id);
      setAddressForm({ ...emptyAddressForm, isDefault: false });
      setShowAddressForm(false);
    } catch (err) {
      setAddressError(
        err instanceof Error ? err.message : t("order.errorCreateAddress")
      );
    } finally {
      setSavingAddress(false);
    }
  };

  const updateAddressField = <K extends keyof AddressRequest>(
    field: K,
    value: AddressRequest[K]
  ) => {
    setAddressForm((current) => ({ ...current, [field]: value }));
  };

  if (loading) {
    return (
      <div className="order-page">
        <Header />
        <div className="order-shell">
          <div className="order-loading">{t("order.loadingInfo")}</div>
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
            <h2>{t("order.noData")}</h2>
            <p>{t("order.noDataDesc")}</p>
            <Button className="order-secondary-btn" onClick={() => navigate("/")}>
              {t("common.backToHome")}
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
            <div className="order-badge">{t("order.workspace")}</div>
            <h1 className="order-hero-title">
              {t("order.reviewDetails")}
              <span>{t("order.reviewLocked")}</span>
            </h1>
            <div className="order-hero-points">
              <div className="order-hero-point">
                <strong>{draft.source === "cart" ? t("order.cartCheckout") : t("order.buyNow")}</strong>
              </div>
              <div className="order-hero-point">
                <strong>{t("order.itemCount", { count: totalItems })}</strong>
                <p>{t("order.groupedInfo")}</p>
              </div>
              <div className="order-hero-point">
                <strong>{previewLoading ? t("common.refreshing") : formatCurrency(totalPrice)}</strong>
              </div>
            </div>
          </div>

          <aside className="order-hero-aside">
            <div>
              <h2>{t("order.readyForDelivery")}</h2>
            </div>
            <div className="order-highlight">
              <div className="order-highlight-row">
                <span>{t("order.draftSource")}</span>
                <span>{draft.source === "cart" ? t("order.cartCheckout") : t("order.buyNow")}</span>
              </div>
              <div className="order-highlight-row">
                <span>{t("order.promotionSavings")}</span>
                <span>{formatCurrency(totalDiscount)}</span>
              </div>
              <div className="order-highlight-row">
                <span>{t("order.estimatedCharge")}</span>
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
                  <h3>{t("order.shippingAddress")}</h3>
                  <p>{t("order.addressSelectInfo")}</p>
                </div>
                <button
                  type="button"
                  className="order-address-add-btn"
                  onClick={() => {
                    setAddressError(null);
                    setShowAddressForm((current) => !current);
                  }}
                >
                  {showAddressForm ? t("common.cancel") : t("order.addAddress")}
                </button>
              </div>

              {showAddressForm && (
                <form className="order-address-form" onSubmit={handleCreateAddress}>
                  <label>
                    <span>{t("order.receiverName")}</span>
                    <input
                      value={addressForm.receiverName}
                      onChange={(event) => updateAddressField("receiverName", event.target.value)}
                      autoComplete="name"
                    />
                  </label>
                  <label>
                    <span>{t("order.receiverPhone")}</span>
                    <input
                      value={addressForm.phone}
                      onChange={(event) => updateAddressField("phone", event.target.value)}
                      autoComplete="tel"
                    />
                  </label>
                  <label className="order-address-form-wide">
                    <span>{t("order.addressDetail")}</span>
                    <input
                      value={addressForm.detail}
                      onChange={(event) => updateAddressField("detail", event.target.value)}
                      autoComplete="address-line1"
                    />
                  </label>
                  <label>
                    <span>{t("order.ward")}</span>
                    <input
                      value={addressForm.ward}
                      onChange={(event) => updateAddressField("ward", event.target.value)}
                      autoComplete="address-level3"
                    />
                  </label>
                  <label>
                    <span>{t("order.district")}</span>
                    <input
                      value={addressForm.district}
                      onChange={(event) => updateAddressField("district", event.target.value)}
                      autoComplete="address-level2"
                    />
                  </label>
                  <label className="order-address-form-wide">
                    <span>{t("order.city")}</span>
                    <input
                      value={addressForm.city}
                      onChange={(event) => updateAddressField("city", event.target.value)}
                      autoComplete="address-level1"
                    />
                  </label>
                  <label className="order-address-default order-address-form-wide">
                    <input
                      type="checkbox"
                      checked={addressForm.isDefault}
                      onChange={(event) => updateAddressField("isDefault", event.target.checked)}
                    />
                    <span>{t("order.setDefaultAddress")}</span>
                  </label>
                  {addressError && (
                    <div className="order-message error order-address-form-wide">{addressError}</div>
                  )}
                  <Button
                    className="order-primary-btn order-address-form-wide"
                    type="submit"
                    disabled={savingAddress}
                  >
                    {savingAddress ? t("order.savingAddress") : t("order.saveAddress")}
                  </Button>
                </form>
              )}

              {addresses.length === 0 && !showAddressForm ? (
                <div className="order-note">{t("order.noAddress")}</div>
              ) : addresses.length > 0 ? (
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
                          {address.isDefault && <span className="order-pill">{t("common.default")}</span>}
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
              ) : null}
            </section>

            <section className="order-panel">
              <div className="order-panel-header">
                <div>
                  <h3>{t("order.voucher")}</h3>
                  <p>{t("order.voucherInfo")}</p>
                </div>
              </div>

              <label className="order-voucher-input">
                <span style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>{t("order.voucherCode")}</span>
                <input
                  value={voucherCode}
                  onChange={(event) => setVoucherCode(event.target.value)}
                  placeholder={t("order.voucherPlaceholder")}
                />
              </label>
            </section>

            <section className="order-panel">
              <div className="order-panel-header">
                <div>
                  <h3>{t("order.paymentMethod")}</h3>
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
                      <strong>{t("order.cod")}</strong>
                      <span className="order-payment-tag">{t("order.availableNow")}</span>
                    </div>
                    <p className="order-payment-text">
                      {t("order.codInfo")}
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
                      <strong>{t("order.onlinePayment")}</strong>
                      <span className="order-payment-tag">VNPAY</span>
                    </div>
                  </label>
                </div>
              </div>
            </section>

            <section className="order-panel">
              <div className="order-panel-header">
                <div>
                  <h3>{t("order.itemsTitle")}</h3>
                </div>
                {previewLoading ? <span className="order-pill">{t("order.refreshingPrices")}</span> : null}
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
                          <span>{t("common.quantity")}: {item.quantity}</span>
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
                            {t("order.savedAmount", { amount: formatCurrency(discountAmount) })}
                          </div>
                        ) : null}
                      </div>
                      <div className="order-item-price">
                        <span>{t("order.unitPrice", { price: formatCurrency(unitPrice) })}</span>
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
            <h3>{t("order.summary")}</h3>

            <div className="order-summary-block">
              <div className="order-summary-row">
                <span>{t("common.products")}</span>
                <strong>{totalItems}</strong>
              </div>
              <div className="order-summary-row">
                <span>{t("order.subtotal")}</span>
                <strong>{formatCurrency(totalAmount)}</strong>
              </div>
              <div className="order-summary-row">
                <span>{t("order.promotionSavings")}</span>
                <strong style={{ color: "#b91c1c" }}>-{formatCurrency(totalDiscount)}</strong>
              </div>
              {shopPromotionDiscount > 0 ? (
                <div className="order-summary-row">
                  <span>{t("siteWideDiscount.shopPromotionSavings")}</span>
                  <strong style={{ color: "#b91c1c" }}>-{formatCurrency(shopPromotionDiscount)}</strong>
                </div>
              ) : null}
              {siteWideDiscount > 0 ? (
                <div className="order-summary-row">
                  <span>{t("siteWideDiscount.siteWideSavings")}</span>
                  <strong style={{ color: "#b91c1c" }}>-{formatCurrency(siteWideDiscount)}</strong>
                </div>
              ) : null}
              {voucherDiscount > 0 ? (
                <div className="order-summary-row">
                  <span>{t("siteWideDiscount.voucherSavings")}</span>
                  <strong style={{ color: "#b91c1c" }}>-{formatCurrency(voucherDiscount)}</strong>
                </div>
              ) : null}
              <div className="order-summary-row">
                <span>{t("order.shipping")}</span>
                <strong>{t("order.calculatedLater")}</strong>
              </div>
            </div>

            <div className="order-summary-block">
              <div className="order-summary-row">
                <span>{t("order.deliverTo")}</span>
                <strong>{selectedAddress ? selectedAddress.receiverName : t("order.chooseAddress")}</strong>
              </div>
              <div className="order-summary-row">
                <span>{t("order.method")}</span>
                <strong>{paymentMethod === "COD" ? t("order.cod") : t("order.methodOnline")}</strong>
              </div>
              <div className="order-summary-total">
                <div>
                  <span>{t("order.totalToConfirm")}</span>
                  <strong>{formatCurrency(totalPrice)}</strong>
                </div>
              </div>
            </div>

            {paymentMethod === "VNPAY" && (
              <div className="order-note">
                {t("order.vnpayRedirect")}
              </div>
            )}

            <div className="order-actions">
              <Button
                className="order-primary-btn"
                onClick={handleConfirmOrder}
                disabled={submitting || addresses.length === 0}
              >
                {submitting ? t("order.submitting") : t("order.confirm")}
              </Button>
              <Button className="order-secondary-btn" onClick={handleBack} disabled={submitting}>
                {t("common.back")}
              </Button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
