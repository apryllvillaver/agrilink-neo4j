import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ReceiptText, Save, Send, Trash2 } from "lucide-react";
import api from "../utils/api";

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [editing, setEditing] = useState({});
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setLoading(true);

      const { data } = await api.get("/transactions");
      setTransactions(data);

      const initialEditing = {};

      data.forEach((transaction) => {
        initialEditing[transaction.id] = {
          pricePerUnit:
            Number(transaction.pricePerUnit || 0) === 0
              ? ""
              : transaction.pricePerUnit,
          notes: transaction.notes || ""
        };
      });

      setEditing(initialEditing);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to load transactions."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function updateLocalField(id, field, value) {
    setEditing((prev) => ({
      ...prev,
      [id]: {
        ...prev[id],
        [field]: value
      }
    }));
  }

  async function saveDetails(transactionId) {
    try {
      const details = editing[transactionId] || {};

      const { data } = await api.patch(
        `/transactions/${encodeURIComponent(transactionId)}/details`,
        {
          pricePerUnit: details.pricePerUnit,
          notes: details.notes
        }
      );

      toast.success(data.message || "Transaction updated successfully.");
      load();
    } catch (error) {
      console.error("Save details error:", error.response?.data || error);

      toast.error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to update transaction."
      );
    }
  }

  async function sendReceipt(transactionId) {
    try {
      const details = editing[transactionId] || {};

      await api.patch(
        `/transactions/${encodeURIComponent(transactionId)}/details`,
        {
          pricePerUnit: details.pricePerUnit,
          notes: details.notes
        }
      );

      const { data } = await api.patch(
        `/transactions/${encodeURIComponent(transactionId)}/send-receipt`,
        {}
      );

      toast.success(data.message || "Receipt sent successfully.");
      load();
    } catch (error) {
      console.error("Send receipt error:", error.response?.data || error);

      toast.error(
        error.response?.data?.error ||
          error.response?.data?.message ||
          error.message ||
          "Failed to send receipt."
      );
    }
  }

  async function remove(transactionId) {
    if (!confirm("Delete this transaction?")) return;

    try {
      await api.delete(`/transactions/${encodeURIComponent(transactionId)}`);
      toast.success("Transaction deleted successfully.");
      load();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to delete transaction."
      );
    }
  }

  return (
    <section className="page-section">
      <div className="section-head">
        <div>
          <h2>Transactions</h2>
          <p>Track fulfilled crop supply records from farmers to markets.</p>
        </div>
      </div>

      <div className="table-card">
        {loading ? (
          <div className="empty-card">Loading transactions...</div>
        ) : transactions.length === 0 ? (
          <div className="empty-card">No transactions found.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Farmer</th>
                <th>Crop</th>
                <th>Market</th>
                <th>Quantity</th>
                <th>Source</th>
                <th>Price</th>
                <th>Notes</th>
                <th>Receipt</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {transactions.map((transaction) => {
                const details = editing[transaction.id] || {};

                return (
                  <tr key={transaction.id}>
                    <td>{transaction.date}</td>
                    <td>{transaction.farmerName}</td>
                    <td>{transaction.cropName}</td>
                    <td>{transaction.marketName}</td>
                    <td>
                      {transaction.quantity} {transaction.unit}
                    </td>
                    <td>{transaction.source}</td>

                    <td>
                      <input
                        className="table-input price-input"
                        type="number"
                        min="0"
                        value={details.pricePerUnit}
                        placeholder="₱"
                        onChange={(event) =>
                          updateLocalField(
                            transaction.id,
                            "pricePerUnit",
                            event.target.value
                          )
                        }
                      />
                    </td>

                    <td>
                      <input
                        className="table-input notes-input"
                        value={details.notes}
                        placeholder="Add notes..."
                        onChange={(event) =>
                          updateLocalField(
                            transaction.id,
                            "notes",
                            event.target.value
                          )
                        }
                      />
                    </td>

                    <td>
                      {transaction.receiptSent ? (
                        <span className="receipt-badge">
                          <ReceiptText size={14} />
                          Sent
                        </span>
                      ) : (
                        <span className="muted">Not sent</span>
                      )}
                    </td>

                    <td>
                      <div className="action-row">
                        <button
                          className="icon-action"
                          title="Save price and notes"
                          onClick={() => saveDetails(transaction.id)}
                        >
                          <Save size={16} />
                        </button>

                        <button
                          className="icon-action"
                          title="Send receipt to buyer"
                          onClick={() => sendReceipt(transaction.id)}
                        >
                          <Send size={16} />
                        </button>

                        <button
                          className="icon-action danger"
                          title="Delete transaction"
                          onClick={() => remove(transaction.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}