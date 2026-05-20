import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ReceiptText } from "lucide-react";
import api from "../utils/api";

const statusClass = (status) =>
  `status ${String(status || "").toLowerCase().replaceAll(" ", "-")}`;

export default function MyRequests() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setLoading(true);
      const { data } = await api.get("/requests");
      setItems(data);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to load your requests."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function formatPeso(value) {
    return `₱${Number(value || 0).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  }

  return (
    <section className="page-section">
      <div className="section-head">
        <div>
          <h2>My Supply Requests</h2>
          <p>Track your market's requested crops, approval status, and receipts.</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-card">Loading your requests...</div>
      ) : items.length === 0 ? (
        <div className="empty-card">
          No requests yet. Browse crops and submit your first request.
        </div>
      ) : (
        <div className="request-grid">
          {items.map((request) => {
            const receipt = request.receipt;
            const showReceipt = receipt && receipt.receiptSent;

            return (
              <article className="request-card" key={request.id}>
                <div className="request-top">
                  <span className={statusClass(request.status)}>
                    {request.status}
                  </span>
                  <small>{request.requestDate}</small>
                </div>

                <h3>{request.cropName}</h3>

                <p>
                  <strong>
                    {request.quantity} {request.unit}
                  </strong>{" "}
                  requested from <strong>{request.marketName}</strong>
                </p>

                <p className="muted">
                  Preferred farmer: {request.farmerName || "Any available farmer"}
                </p>

                {request.note && <div className="note-box">{request.note}</div>}

                {showReceipt ? (
                  <div className="receipt-card">
                    <div className="receipt-title">
                      <ReceiptText size={18} />
                      <strong>Receipt Attached</strong>
                    </div>

                    <div className="receipt-row">
                      <span>Price per unit</span>
                      <strong>{formatPeso(receipt.pricePerUnit)}</strong>
                    </div>

                    <div className="receipt-row">
                      <span>Quantity</span>
                      <strong>
                        {request.quantity} {request.unit}
                      </strong>
                    </div>

                    <div className="receipt-row total">
                      <span>Total</span>
                      <strong>{formatPeso(receipt.totalAmount)}</strong>
                    </div>

                    {receipt.notes && (
                      <div className="receipt-notes">
                        <span>Notes</span>
                        <p>{receipt.notes}</p>
                      </div>
                    )}

                    <small className="muted">
                      Receipt sent on {receipt.receiptDate || "N/A"}
                    </small>
                  </div>
                ) : request.status === "Completed" || request.status === "Approved" ? (
                  <div className="receipt-pending">
                    Receipt not yet sent by the Agriculture Officer.
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}