import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, Clock3, Trash2, XCircle } from "lucide-react";
import api from "../utils/api";

export default function Requests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");

  async function load() {
    try {
      setLoading(true);
      const { data } = await api.get("/requests");
      setRequests(data);
    } catch (error) {
      toast.error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to load requests."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function setStatus(id, status) {
    try {
      setUpdatingId(id);

      const { data } = await api.patch(`/requests/${id}/status`, { status });

      setRequests((prev) =>
        prev.map((request) =>
          request.id === id
            ? {
                ...request,
                status
              }
            : request
        )
      );

      toast.success(data.message || `Request marked as ${status}.`);

      const refreshed = await api.get("/requests");
      setRequests(refreshed.data);
    } catch (error) {
      toast.error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to update request status."
      );
    } finally {
      setUpdatingId("");
    }
  }

  async function remove(id) {
    if (!confirm("Delete this supply request?")) return;

    try {
      await api.delete(`/requests/${id}`);
      toast.success("Request deleted successfully.");

      setRequests((prev) => prev.filter((request) => request.id !== id));
    } catch (error) {
      toast.error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to delete request."
      );
    }
  }

  function statusClass(status) {
    const value = String(status || "").toLowerCase();

    if (value === "approved") return "status approved";
    if (value === "rejected") return "status rejected";
    if (value === "completed") return "status completed";
    if (value === "cancelled") return "status rejected";

    return "status pending";
  }

  function shouldShowApproveReject(status) {
    return status === "Pending";
  }

  function shouldShowComplete(status) {
    return status === "Approved";
  }

  return (
    <section className="page-section">
      <div className="section-head">
        <div>
          <h2>Supply Requests</h2>
          <p>Review crop requests submitted by markets and buyers.</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-card">Loading supply requests...</div>
      ) : requests.length === 0 ? (
        <div className="empty-card">No supply requests found.</div>
      ) : (
        <div className="request-grid">
          {requests.map((request) => {
            const isUpdating = updatingId === request.id;

            return (
              <article key={request.id} className="request-card">
                <div className="request-top">
                  <span className={statusClass(request.status)}>
                    {request.status}
                  </span>

                  <span>{request.requestDate}</span>
                </div>

                <h3>{request.cropName}</h3>

                <p>
                  <strong>
                    {request.quantity} {request.unit}
                  </strong>{" "}
                  requested by <strong>{request.marketName}</strong>
                </p>

                <p className="muted">
                  Preferred farmer:{" "}
                  {request.farmerName || "Any available farmer"}
                </p>

                {request.note && (
                  <div className="request-note">{request.note}</div>
                )}

                <div className="request-actions">
                  {shouldShowApproveReject(request.status) && (
                    <>
                      <button
                        className="soft-btn"
                        disabled={isUpdating}
                        onClick={() => setStatus(request.id, "Approved")}
                      >
                        <CheckCircle2 size={16} />
                        {isUpdating ? "Updating..." : "Approve"}
                      </button>

                      <button
                        className="soft-btn"
                        disabled={isUpdating}
                        onClick={() => setStatus(request.id, "Rejected")}
                      >
                        <XCircle size={16} />
                        {isUpdating ? "Updating..." : "Reject"}
                      </button>
                    </>
                  )}

                  {shouldShowComplete(request.status) && (
                    <button
                      className="primary-btn"
                      disabled={isUpdating}
                      onClick={() => setStatus(request.id, "Completed")}
                    >
                      <Clock3 size={16} />
                      {isUpdating ? "Updating..." : "Complete"}
                    </button>
                  )}

                  <button
                    className="icon-action danger"
                    disabled={isUpdating}
                    onClick={() => remove(request.id)}
                    title="Delete request"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}