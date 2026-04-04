import "./MarketingPage.css";

export const MarketingPage = () => {
  const campaigns = [
    {
      id: 1,
      name: "Flash Sale - Giảm 30%",
      type: "Flash Sale",
      status: "running",
      startDate: "01/04/2025",
      endDate: "05/04/2025",
      budget: "₫5.000.000",
      reach: 15420,
      conversion: 2.8,
    },
    {
      id: 2,
      name: "Khuyến mãi Mua 2 Tặng 1",
      type: "Voucher",
      status: "upcoming",
      startDate: "10/04/2025",
      endDate: "15/04/2025",
      budget: "₫3.000.000",
      reach: 0,
      conversion: 0,
    },
  ];

  return (
    <div className="marketing-page">
      <div className="page-header">
        <h1>Kênh Marketing</h1>
        <button className="btn-primary">+ Tạo Chiến Dịch</button>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <p className="stat-label">Tổng Tiếp Cận</p>
          </div>
          <p className="stat-value">15.420</p>
          <p className="stat-change success">↑ 12% hôm nay</p>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <p className="stat-label">Chi Phí</p>
          </div>
          <p className="stat-value">₫8.000.000</p>
          <p className="stat-change">↑ 5% so với tuần trước</p>
        </div>
        <div className="stat-card">
          <div className="stat-header">
            <p className="stat-label">Tỷ Lệ Chuyển Đổi</p>
          </div>
          <p className="stat-value">3.2%</p>
          <p className="stat-change warning">↓ 0.5% so với tuần trước</p>
        </div>
      </div>

      {/* Campaigns Table */}
      <div className="campaigns-section">
        <h2>Chiến Dịch Quảng Cáo Của Tôi</h2>
        <div className="table-container">
          <table className="campaigns-table">
            <thead>
              <tr>
                <th>Tên Chiến Dịch</th>
                <th>Loại</th>
                <th>Trạng Thái</th>
                <th>Thời Gian</th>
                <th>Ngân Sách</th>
                <th>Tiếp Cận</th>
                <th>CTR</th>
                <th>Thao Tác</th>
              </tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => (
                <tr key={campaign.id}>
                  <td className="campaign-name">{campaign.name}</td>
                  <td>
                    <span className="type-badge">{campaign.type}</span>
                  </td>
                  <td>
                    <span className={`status ${campaign.status}`}>
                      {campaign.status === "running" ? "Đang chạy" : "Sắp diễn ra"}
                    </span>
                  </td>
                  <td className="date-range">
                    {campaign.startDate} - {campaign.endDate}
                  </td>
                  <td className="budget">{campaign.budget}</td>
                  <td>{campaign.reach.toLocaleString()}</td>
                  <td>{campaign.conversion.toFixed(1)}%</td>
                  <td>
                    <div className="actions">
                      <button className="action-btn" title="Chỉnh sửa">
                        ✏️
                      </button>
                      <button className="action-btn" title="Xem báo cáo">
                        📊
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
