
import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:3001";

const formatMoney = (value) =>
  Number(value || 0).toLocaleString("vi-VN") + " đ";

function App() {
  const [form, setForm] = useState({
    studentId: "SV002",
    courseId: "INT101",
    courseName: "Nhập môn tích hợp hệ thống",
    fee: 1500000,
    mode: "p2p",
    enableNotification: false,
  });

  const [registrations, setRegistrations] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  // Lấy danh sách đăng ký từ Backend
  async function loadRegistrations() {
    try {
      const response = await fetch(`${API}/registrations`);

      if (!response.ok) {
        throw new Error("Không thể tải dữ liệu");
      }

      const data = await response.json();

      setRegistrations(Array.isArray(data) ? data : []);
      setConnected(true);
    } catch {
      setConnected(false);
    }
  }

  useEffect(() => {
    loadRegistrations();
  }, []);

  // Cập nhật thông tin biểu mẫu
  function handleChange(e) {
    const { name, value, checked, type } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  // Đăng ký học phần
  async function handleSubmit(e) {
    e.preventDefault();

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch(`${API}/registrations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          fee: Number(form.fee),
          eventType: "COURSE_REGISTERED",
          enableNotification:
            form.mode === "p2p" && form.enableNotification,
        }),
      });

      const data = await response.json();

      setResult(data);
      setConnected(true);

      if (!response.ok || !data.success) {
        setError(data.message || "Tích hợp chưa thành công");
      }

      await loadRegistrations();
    } catch {
      setError(
        "Không nhận được phản hồi từ Academic Backend. Hãy kiểm tra cổng 3001 và lịch sử đăng ký trước khi thử lại."
      );

      await loadRegistrations();
    } finally {
      setLoading(false);
    }
  }

  const successCount = registrations.filter(
    (item) => item.status === "SUCCESS"
  ).length;

  const failedCount = registrations.filter(
    (item) => item.status === "FAILED"
  ).length;

  const integration = result?.integration;

  return (
    <>
      <header className="header">
        <div className="header-content">
          <div className="brand">
            <strong>Academic</strong>
            <span>Quản lý đăng ký học phần</span>
          </div>

          <span className={connected ? "online" : "offline"}>
            ● {connected ? "Đã kết nối" : "Mất kết nối"}
          </span>
        </div>
      </header>

      <main className="container">
        <div className="page-heading">
          <div>
            <h1>Đăng ký học phần</h1>
            <p>
              Thử nghiệm kiến trúc Point-to-Point
              và Hub-and-Spoke trong EAI.
            </p>
          </div>

          <button
            className="secondary-button"
            onClick={loadRegistrations}
          >
            Làm mới dữ liệu
          </button>
        </div>

        <div className="stats">
          <div className="stat-card">
            <strong>{registrations.length}</strong>
            <span>Tổng lượt đăng ký</span>
          </div>

          <div className="stat-card">
            <strong className="green">{successCount}</strong>
            <span>Tích hợp thành công</span>
          </div>

          <div className="stat-card">
            <strong className="red">{failedCount}</strong>
            <span>Tích hợp thất bại</span>
          </div>
        </div>

        <div className="main-grid">
          <section className="panel">
            <h2>Thông tin đăng ký</h2>
            <p className="description">
              Nhập thông tin sinh viên và học phần.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <label>
                  Mã sinh viên
                  <input
                    name="studentId"
                    value={form.studentId}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label>
                  Mã học phần
                  <input
                    name="courseId"
                    value={form.courseId}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="full-width">
                  Tên học phần
                  <input
                    name="courseName"
                    value={form.courseName}
                    onChange={handleChange}
                    required
                  />
                </label>

                <label className="full-width">
                  Học phí (VNĐ)
                  <input
                    type="number"
                    name="fee"
                    min="1"
                    value={form.fee}
                    onChange={handleChange}
                    required
                  />
                </label>
              </div>

              <div className="separator" />

              <h3>Kiến trúc tích hợp</h3>

              <label
                className={`mode-option ${
                  form.mode === "p2p" ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="mode"
                  value="p2p"
                  checked={form.mode === "p2p"}
                  onChange={handleChange}
                />
                <div>
                  <strong>Point-to-Point</strong>
                  <small>Kết nối trực tiếp giữa các ứng dụng</small>
                </div>
              </label>

              <label
                className={`mode-option ${
                  form.mode === "hub" ? "selected" : ""
                }`}
              >
                <input
                  type="radio"
                  name="mode"
                  value="hub"
                  checked={form.mode === "hub"}
                  onChange={handleChange}
                />
                <div>
                  <strong>Hub-and-Spoke</strong>
                  <small>Kết nối thông qua Integration Hub</small>
                </div>
              </label>

              {form.mode === "p2p" ? (
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    name="enableNotification"
                    checked={form.enableNotification}
                    onChange={handleChange}
                  />
                  Bật tích hợp Notification
                </label>
              ) : (
                <div className="info-box">
                  Notification được điều khiển bằng cấu hình
                  của Integration Hub.
                  <br />
                  <a
                    href="http://localhost:3005/health"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Kiểm tra trạng thái Hub
                  </a>
                </div>
              )}

              <button
                type="submit"
                className="primary-button"
                disabled={loading}
              >
                {loading
                  ? "Đang xử lý tích hợp..."
                  : "Đăng ký học phần"}
              </button>
            </form>
          </section>

          <section className="panel">
            <h2>Kết quả tích hợp</h2>
            <p className="description">
              Theo dõi kết quả truyền dữ liệu giữa các hệ thống.
            </p>

            {error && <div className="error-box">{error}</div>}

            {result ? (
              <>
                <div
                  className={
                    result.success ? "success-box" : "error-box"
                  }
                >
                  {result.success
                    ? "✓ Đăng ký học phần thành công"
                    : "Tích hợp chưa hoàn tất"}
                </div>

                <div className="result-row">
                  <span>Mô hình tích hợp</span>
                  <strong>{integration?.mode || "—"}</strong>
                </div>

                <div className="result-row">
                  <span>Số lượng kết nối</span>
                  <strong>
                    {integration?.connectionCount ?? "—"}
                  </strong>
                </div>

                <div className="result-row">
                  <span>Mã đăng ký</span>
                  <strong className="registration-id">
                    {result.registration?.registrationId || "—"}
                  </strong>
                </div>

                {integration?.hubAvailable === false && (
                  <div className="error-box">
                    Không thể kết nối tới Integration Hub.
                  </div>
                )}

                <h3 className="result-title">
                  Trạng thái từng ứng dụng
                </h3>

                {(integration?.results || []).map((item, index) => (
                  <div className="service-row" key={index}>
                    <div>
                      <strong>
                        {item.service || item.target || `Dịch vụ ${index + 1}`}
                      </strong>
                      <small>
                        HTTP: {item.status ?? item.httpStatus ?? "—"}
                      </small>
                    </div>

                    <span
                      className={`status ${
                        item.skipped
                          ? "pending"
                          : item.success === true
                          ? "success"
                          : item.success === false
                          ? "failed"
                          : "pending"
                      }`}
                    >
                      {item.skipped
                        ? "Bỏ qua"
                        : item.success === true
                        ? "Thành công"
                        : item.success === false
                        ? "Thất bại"
                        : "Xem chi tiết"}
                    </span>
                  </div>
                ))}

                <details>
                  <summary>Chi tiết phản hồi API</summary>
                  <pre>{JSON.stringify(result, null, 2)}</pre>
                </details>
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">⇄</div>
                <strong>
                  {loading ? "Đang xử lý..." : "Chưa có kết quả"}
                </strong>
                <p>
                  Thực hiện đăng ký học phần để xem kết quả
                  tích hợp tại đây.
                </p>
              </div>
            )}
          </section>
        </div>

        <section className="panel history">
          <h2>Lịch sử đăng ký học phần</h2>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Mã đăng ký</th>
                  <th>Mã SV</th>
                  <th>Học phần</th>
                  <th>Học phí</th>
                  <th>Mô hình</th>
                  <th>Kết nối</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>

              <tbody>
                {registrations.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="empty-table">
                      Chưa có lượt đăng ký nào
                    </td>
                  </tr>
                ) : (
                  [...registrations].reverse().map((item) => (
                    <tr key={item.registrationId}>
                      <td className="id-cell">
                        {item.registrationId}
                      </td>
                      <td>{item.studentId}</td>
                      <td>{item.courseName}</td>
                      <td>{formatMoney(item.fee)}</td>
                      <td>
                        {item.mode === "p2p"
                          ? "Point-to-Point"
                          : "Hub-and-Spoke"}
                      </td>
                      <td>
                        {item.integrationResult?.connectionCount ?? "—"}
                      </td>
                      <td>
                        <span
                          className={`status ${
                            item.status === "SUCCESS"
                              ? "success"
                              : "failed"
                          }`}
                        >
                          {item.status === "SUCCESS"
                            ? "Thành công"
                            : "Thất bại"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <h2>Ứng dụng liên kết</h2>

          <div className="app-links">
            <a href="http://localhost:5002"
              target="_blank" rel="noreferrer">
              LMS ↗
              <small>Quản lý ghi danh</small>
            </a>

            <a href="http://localhost:5003"
              target="_blank" rel="noreferrer">
              Finance ↗
              <small>Quản lý học phí</small>
            </a>

            <a href="http://localhost:5004"
              target="_blank" rel="noreferrer">
              Notification ↗
              <small>Thông báo sinh viên</small>
            </a>

            <a href="http://localhost:3005/health"
              target="_blank" rel="noreferrer">
              Integration Hub ↗
              <small>Trạng thái Hub</small>
            </a>
          </div>
        </section>

        <footer>
          Chủ đề 05 — Nhập môn tích hợp hệ thống
          <br />
          Point-to-Point & Hub-and-Spoke
        </footer>
      </main>
    </>
  );
}

export default App;
