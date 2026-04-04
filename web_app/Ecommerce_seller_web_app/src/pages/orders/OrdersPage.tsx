import { useState } from "react";
import "./OrdersPage.css";

export const OrdersPage = () => {
  const [activeTab, setActiveTab] = useState("all");

  const orders = [
    {
      id: "ORD-001",
      customer: "Nguyễn Văn A",
      totalPrice: "₫485.000",
      items: 2,
      status: "completed",
      date: "01/04/2025",
      paymentStatus: "paid",
    },
    {
      id: "ORD-002",
      customer: "Trần Thị B",
      totalPrice: "₫325.500",
      items: 1,
      status: "shipping",
      date: "02/04/2025",
      paymentStatus: "paid",
    },
    {
      id: "ORD-003",
      customer: "Phạm Minh C",
      totalPrice: "₫750.000",
      items: 3,
      status: "pending",
      date: "03/04/2025",
      paymentStatus: "pending",
    },
    {
      id: "ORD-004",
      customer: "Hồ Thị D",
      totalPrice: "₫215.000",
      items: 1,
      status: "cancelled",
      date: "03/04/2025",
      paymentStatus: "refunded",
    },
  ];

  const tabs = [
    { id: "all", label: "Tất cả", count: orders.length },
    { id: "pending", label: "Chờ xác nhận", count: 1 },
    { id: "shipping", label: "Đang giao", count: 1 },
    { id: "completed", label: "Đã giao", count: 1 },
    { id: "cancelled", label: "Đã hủy", count: 1 },
  ];

  const filteredOrders = activeTab === "all" 
    ? orders 
    : orders.filter(o => o.status === activeTab);

  const statusLabels = {
    pending: "Chờ xác nhận",
    shipping: "Đang giao",
    completed: "Đã giao",
    cancelled: "Đã hủy",
  };

  const paymentLabels = {
    pending: "Chưa trả",
    paid: "Đã trả",
    refunded: "Đã hoàn",
  };

  return (
    <div className="orders-page">
      <div className="page-header">
        <h1>Đơn Hàng</h1>
      </div>

      {/* Tabs */}
      <div className="tabs-section">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            <span className="tab-count">{tab.count > 0 ? tab.count : ""}</span>
          </button>
        ))}
      </div>

      {/* Filter Section */}
      <div className="filter-section">
        <input
          type="text"
          placeholder="Tìm kiếm đơn hàng..."
          className="search-input"
        />
        <select className="filter-select">
          <option>Tất cả trạng thái</option>
          <option value="pending">Chờ xác nhận</option>
          <option value="shipping">Đang giao</option>
          <option value="completed">Đã giao</option>
          <option value="cancelled">Đã hủy</option>
        </select>
      </div>

      {/* Orders Table */}
      <div className="table-container">
        <table className="orders-table">
          <thead>
            <tr>
              <th style={{ width: "12%" }}>Mã Đơn</th>
              <th style={{ width: "18%" }}>Khách Hàng</th>
              <th style={{ width: "10%" }}>Số Lượng</th>
              <th style={{ width: "15%" }}>Tổng Tiền</th>
              <th style={{ width: "15%" }}>Trạng Thái</th>
              <th style={{ width: "15%" }}>Thanh Toán</th>
              <th style={{ width: "12%" }}>Thao Tác</th>
            </tr>
          </thead>
          <tbody>
            {filteredOrders.length > 0 ? (
              filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td className="order-id">{order.id}</td>
                  <td>{order.customer}</td>
                  <td className="items-count">{order.items}</td>
                  <td className="price">{order.totalPrice}</td>
                  <td>
                    <span className={`status ${order.status}`}>
                      {statusLabels[order.status as keyof typeof statusLabels]}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`payment ${order.paymentStatus === "paid" ? "paid" : "pending"}`}
                    >
                      {paymentLabels[order.paymentStatus as keyof typeof paymentLabels]}
                    </span>
                  </td>
                  <td>
                    <div className="actions">
                      <button className="action-btn" title="Xem chi tiết">
                        👁️
                      </button>
                      <button className="action-btn" title="Xử lý">
                        📦
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="empty-state">
                  Không có đơn hàng nào
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
