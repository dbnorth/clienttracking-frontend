import apiClient from "./services.js";
import Utils from "../config/utils.js";

var baseurl = "";
if (import.meta.env.DEV) {
  baseurl = "http://localhost:3200/clienttracking/";
} else {
  baseurl = "/clienttracking/";
}

export default {
  getServiceStatusTimeseries(params) {
    return apiClient.get("/stats/service-status-timeseries", { params });
  },
  getClientsAddedTimeseries(params) {
    return apiClient.get("/stats/clients-added-timeseries", { params });
  },
  getServiceCountsTimeseries(params) {
    return apiClient.get("/stats/service-counts-timeseries", { params });
  },
  /** Binary PDF download — bypasses JSON transformResponse on the shared client. */
  async downloadOrganizationReportPdf(params) {
    const user = Utils.getStore("user");
    const headers = {
      Accept: "application/pdf",
      "X-Requested-With": "XMLHttpRequest",
    };
    if (user?.token) headers.Authorization = `Bearer ${user.token}`;
    if (
      user?.role === "superadmin" &&
      user.actingOrganizationId != null &&
      user.actingOrganizationId !== ""
    ) {
      headers["X-Acting-Organization-Id"] = String(user.actingOrganizationId);
    }
    const qs = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => {
      if (v != null && v !== "") qs.set(k, String(v));
    });
    const res = await fetch(`${baseurl}stats/organization-report-pdf?${qs.toString()}`, {
      method: "GET",
      headers,
      credentials: "include",
    });
    if (!res.ok) {
      let message = "Could not generate PDF.";
      try {
        const errBody = await res.json();
        if (errBody?.message) message = errBody.message;
      } catch {
        /* ignore */
      }
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }
    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="([^"]+)"/i);
    const filename = match?.[1] || `organization-stats-${params?.fromDate || "report"}.pdf`;
    return { blob, filename };
  },
};
