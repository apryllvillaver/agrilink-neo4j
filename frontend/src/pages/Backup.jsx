import React, { useState } from "react";
import toast from "react-hot-toast";
import { DatabaseBackup, Download, FileJson } from "lucide-react";
import api from "../utils/api";

export default function Backup() {
  const [downloading, setDownloading] = useState(false);

  async function downloadBackup() {
    try {
      setDownloading(true);

      const response = await api.get("/backup/download", {
        responseType: "blob"
      });

      const blob = new Blob([response.data], {
        type: "application/json"
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = `agrilink-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      toast.success("Backup downloaded successfully.");
    } catch (error) {
      console.error("Backup download failed:", error);

      if (error.response?.status === 401) {
        toast.error("Your login session expired. Please logout and login again.");
      } else {
        toast.error(
          error.response?.data?.message ||
            error.message ||
            "Failed to download backup."
        );
      }
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section className="page-section">
      <div className="section-head">
        <div>
          <h2>Backup</h2>
          <p>
            Download a JSON backup of the AgriLink graph data including farmers,
            farms, crops, markets, requests, transactions, and relationships.
          </p>
        </div>
      </div>

      <div className="backup-card">
        <div className="backup-icon">
          <DatabaseBackup size={34} />
        </div>

        <div>
          <h3>JSON Database Backup</h3>
          <p>
            This backup can be used for record keeping, documentation, and
            project submission evidence.
          </p>
        </div>

        <div className="backup-preview">
          <FileJson size={22} />
          <span>agrilink-backup.json</span>
        </div>

        <button
          className="primary-btn big"
          onClick={downloadBackup}
          disabled={downloading}
        >
          <Download size={18} />
          {downloading ? "Downloading..." : "Download JSON Backup"}
        </button>
      </div>
    </section>
  );
}