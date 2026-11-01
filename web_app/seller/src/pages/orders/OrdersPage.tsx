import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useChat } from "../../features/chat";
import {
  deleteSellerOrder,
  getSellerOrderDetail,
  getSellerOrders,
  updateSellerOrderStatus,
} from "../../features/orders/api";
import type {
  OrderStatus,
  PageResponse,
  SellerOrderDetail,
  SellerOrderSummary,
} from "../../features/orders/types";
import "./OrdersPage.css";

const NEXT_STATUS_OPTIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED", "REJECTED"],
  CREATED: ["CONFIRMED", "CANCELLED", "REJECTED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["REFUNDED"],
  COMPLETED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
  REJECTED: [],
};

const INITIAL_PAGE: PageResponse<SellerOrderSummary> = {
  currentPage: 1,
  totalPages: 0,
  pageSize: 10,
  totalElements: 0,
  data: [],
};

function formatCurrency(value?: number | null) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

function formatDate(value?: string) {
  if (!value) return "--";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function normalizeKeyword(value: string) {
  return value.trim().toLowerCase();
}

export const OrdersPage = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<string>("ALL");
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [pageData, setPageData] = useState<PageResponse<SellerOrderSummary>>(INITIAL_PAGE);
  const [selectedOrder, setSelectedOrder] = useState<SellerOrderDetail | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const { openChat } = useChat();

  const loadOrders = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await getSellerOrders({
        status: activeTab === "ALL" ? undefined : activeTab,
        page,
        size: pageSize,
      });
      setPageData(result);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : t("orders.loadError"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, [activeTab, page, pageSize]);

  const filteredOrders = useMemo(() => {
    const q = normalizeKeyword(keyword);
    if (!q) return pageData.data;

    return pageData.data.filter((order) => {
      const productNames = order.items.map((item) => item.productName ?? "").join(" ");
      return [order.orderId, order.customerName ?? "", order.customerPhone ?? "", productNames]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [keyword, pageData.data]);

  const tabs = [
    "ALL",
    "PENDING",
    "CONFIRMED",
    "PROCESSING",
    "SHIPPING",
    "COMPLETED",
    "CANCELLED",
    "REFUNDED",
    "REJECTED",
  ];

  const getStatusLabel = (status: string) => t(`orders.status.${status}`) || status;

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleViewDetail = async (orderId: string) => {
    setDetailLoading(true);
    setActionMessage(null);
    setError(null);
    setIsModalOpen(true);

    try {
      const detail = await getSellerOrderDetail(orderId);
      setSelectedOrder(detail);
    } catch (detailError) {
      setError(detailError instanceof Error ? detailError.message : t("orders.detailError"));
      setIsModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedOrder(null);
    setDetailLoading(false);
  };

  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
    setBusyOrderId(orderId);
    setActionMessage(null);
    setError(null);

    try {
      const updated = await updateSellerOrderStatus(orderId, status);
      setActionMessage(
        t("orders.updated", { id: orderId, status: getStatusLabel(updated.status) }),
      );

      if (selectedOrder?.orderId === orderId) {
        setSelectedOrder(updated);
      }

      await loadOrders();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : t("orders.updateError"));
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleDelete = async (orderId: string) => {
    const confirmed = window.confirm(t("orders.deleteConfirm", { id: orderId }));
    if (!confirmed) return;

    setBusyOrderId(orderId);
    setActionMessage(null);
    setError(null);

    try {
      await deleteSellerOrder(orderId);
      setActionMessage(t("orders.deleteSuccess", { id: orderId }));

      if (selectedOrder?.orderId === orderId) {
        closeModal();
      }

      const shouldGoPrevPage = page > 1 && pageData.data.length === 1;
      if (shouldGoPrevPage) {
        setPage((current) => current - 1);
      } else {
        await loadOrders();
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : t("orders.deleteError"));
    } finally {
      setBusyOrderId(null);
    }
  };

  const totalFromServer = pageData.totalElements;
  const totalPages = Math.max(pageData.totalPages, 1);

  return (
    <div className="orders-page">
      <div className="page-header">
        <div>
          <h1>{t("orders.title")}</h1>
          <p>{t("orders.subtitle")}</p>
        </div>
        <div className="page-header-meta">
          <span>{t("orders.count", { count: totalFromServer })}</span>
          <span>{t("orders.page", { current: pageData.currentPage || page, total: pageData.totalPages || 1 })}</span>
        </div>
      </div>

      <div className="tabs-section">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={`tab ${activeTab === tab ? "active" : ""}`}
            onClick={() => handleTabChange(tab)}
          >
            {getStatusLabel(tab)}
            {activeTab === tab ? <span className="tab-count">{totalFromServer}</span> : null}
          </button>
        ))}
      </div>

      <div className="filter-section">
        <input
          type="text"
          placeholder={t("orders.searchPlaceholder")}
          className="search-input"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />

        <select
          className="page-size-select"
          value={pageSize}
          onChange={(event) => {
            setPageSize(Number(event.target.value));
            setPage(1);
          }}
        >
          <option value={10}>{t("orders.perPage", { count: 10 })}</option>
          <option value={20}>{t("orders.perPage", { count: 20 })}</option>
          <option value={50}>{t("orders.perPage", { count: 50 })}</option>
        </select>
      </div>

      {actionMessage ? <div className="notice success">{actionMessage}</div> : null}
      {error ? <div className="notice error">{error}</div> : null}

      <div className="table-container">
        <table className="orders-table">
          <thead>
            <tr>
              <th>{t("orders.orderId")}</th>
              <th>{t("orders.customer")}</th>
              <th>{t("orders.product")}</th>
              <th>{t("orders.totalPrice")}</th>
              <th>{t("common.status")}</th>
              <th>{t("orders.createdAt")}</th>
              <th>{t("orders.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="empty-state">
                  {t("orders.loading")}
                </td>
              </tr>
            ) : filteredOrders.length > 0 ? (
              filteredOrders.map((order) => (
                <tr key={order.orderId}>
                  <td className="order-id">{order.orderId}</td>
                  <td>
                    <strong>{order.customerName || t("common.notAvailable")}</strong>
                    <div className="cell-subtext">{order.customerPhone || t("common.notAvailable")}</div>
                  </td>
                  <td>
                    <div className="item-stack">
                      {order.items.slice(0, 2).map((item) => (
                        <div key={`${order.orderId}-${item.productId}-${item.variantInfo ?? "default"}`}>
                          {item.productName || item.productId} x{item.quantity}
                        </div>
                      ))}
                      {order.items.length > 2 ? (
                        <div className="cell-subtext">
                          {t("orders.otherProducts", { count: order.items.length - 2 })}
                        </div>
                      ) : null}
                    </div>
                  </td>
                  <td className="price">{formatCurrency(order.totalPrice)}</td>
                  <td>
                    <span className={`status ${order.status.toLowerCase()}`}>{getStatusLabel(order.status)}</span>
                  </td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td>
                    <div className="actions order-row-actions">
                      <button
                        className="action-btn order-action-button order-action-detail"
                        onClick={() => void handleViewDetail(order.orderId)}
                        disabled={busyOrderId === order.orderId}
                      >
                        {t("orders.detail")}
                      </button>

                      <select
                        className="status-select order-action-status"
                        value={order.status}
                        disabled={busyOrderId === order.orderId || NEXT_STATUS_OPTIONS[order.status].length === 0}
                        onChange={(event) =>
                          void handleUpdateStatus(order.orderId, event.target.value as OrderStatus)
                        }
                      >
                        <option value={order.status} disabled>
                          {getStatusLabel(order.status)}
                        </option>
                        {NEXT_STATUS_OPTIONS[order.status].map((status) => (
                          <option key={status} value={status}>
                            {getStatusLabel(status)}
                          </option>
                        ))}
                      </select>

                      <button
                        className="action-btn danger order-action-button order-action-delete"
                        onClick={() => void handleDelete(order.orderId)}
                        disabled={busyOrderId === order.orderId}
                      >
                        {t("orders.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="empty-state">
                  {t("orders.empty")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination-bar">
        <div className="pagination-summary">
          {t("orders.showing", { visible: pageData.data.length, total: totalFromServer })}
        </div>

        <div className="pagination-actions">
          <button className="pagination-btn" disabled={page <= 1 || loading} onClick={() => setPage(1)}>
            {t("orders.first")}
          </button>
          <button
            className="pagination-btn"
            disabled={page <= 1 || loading}
            onClick={() => setPage((current) => current - 1)}
          >
            {t("orders.prev")}
          </button>
          <span className="pagination-state">{t("orders.page", { current: page, total: totalPages })}</span>
          <button
            className="pagination-btn"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((current) => current + 1)}
          >
            {t("orders.next")}
          </button>
          <button
            className="pagination-btn"
            disabled={page >= totalPages || loading}
            onClick={() => setPage(totalPages)}
          >
            {t("orders.last")}
          </button>
        </div>
      </div>

      {isModalOpen ? (
        <div className="order-modal-backdrop" onClick={closeModal} role="presentation">
          <div className="order-modal" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
            <div className="order-modal-header">
              <div>
                <h2>{t("orders.detailTitle")}</h2>
                <p>{t("orders.detailDescription")}</p>
              </div>
              <button className="modal-close-btn" onClick={closeModal}>
                {t("common.close")}
              </button>
            </div>

            {detailLoading ? (
              <div className="detail-empty">{t("orders.detailLoading")}</div>
            ) : selectedOrder ? (
              <div className="detail-body">
                <div className="detail-grid">
                  <div className="detail-card">
                    <span>{t("orders.orderId")}</span>
                    <strong>{selectedOrder.orderId}</strong>
                  </div>
                  <div className="detail-card">
                    <span>{t("common.status")}</span>
                    <strong>{getStatusLabel(selectedOrder.status)}</strong>
                  </div>
                  <div className="detail-card">
                    <span>{t("orders.customer")}</span>
                    <strong>{selectedOrder.receiverInfoResponse?.receiverName || t("common.notAvailable")}</strong>
                  </div>
                  <div className="detail-card">
                    <span>{t("common.phone")}</span>
                    <strong>{selectedOrder.receiverInfoResponse?.phone || t("common.notAvailable")}</strong>
                  </div>
                  <div className="detail-card wide">
                    <span>{t("orders.shippingAddress")}</span>
                    <strong>
                      {[
                        selectedOrder.receiverInfoResponse?.detail,
                        selectedOrder.receiverInfoResponse?.ward,
                        selectedOrder.receiverInfoResponse?.district,
                        selectedOrder.receiverInfoResponse?.city,
                      ]
                        .filter(Boolean)
                        .join(", ") || t("common.notAvailable")}
                      </strong>
                  </div>
                </div>

                {selectedOrder.userId ? (
                  <div className="customer-chat-panel">
                    <div>
                      <strong>{t("orders.customer")}</strong>
                      <div className="cell-subtext">
                        {selectedOrder.receiverInfoResponse?.receiverName || t("common.notAvailable")}
                      </div>
                    </div>
                    <button
                      className="action-btn"
                      onClick={() =>
                        openChat({
                          participantId: selectedOrder.userId || "",
                          title: selectedOrder.receiverInfoResponse?.receiverName || t("orders.customer"),
                          avatar: undefined,
                        })
                      }
                    >
                      {t("orders.messageCustomer")}
                    </button>
                  </div>
                ) : null}

                <div className="detail-items">
                  {selectedOrder.items.map((item) => (
                    <div
                      key={item.orderItemId ?? `${item.productId}-${item.variantInfo ?? "default"}`}
                      className="detail-item"
                    >
                      <div>
                        <strong>{item.productName || item.productId}</strong>
                        <div className="cell-subtext">
                          {t("orders.variant")}: {item.variantInfo || t("common.notAvailable")} | {t("orders.sku")}:{" "}
                          {item.skuCode || t("common.notAvailable")}
                        </div>
                      </div>
                      <div className="detail-item-metrics">
                        <span>x{item.quantity}</span>
                        <strong>{formatCurrency(item.finalPrice)}</strong>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="detail-total">
                  <span>{t("orders.paymentTotal")}</span>
                  <strong>{formatCurrency(selectedOrder.totalPrice)}</strong>
                </div>
              </div>
            ) : (
              <div className="detail-empty">{t("orders.detailUnavailable")}</div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
