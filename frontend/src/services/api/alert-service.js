import * as mockApi from "../../mock/mock-api.js";
import { apiRequest } from "./api-client.js";
import { getState } from "../../app/state.js";

const session = () => getState().session;
const isDemo = () => Boolean(session()?.demo);

export const alertService = {
  async list() {
    if (isDemo()) return mockApi.listAlerts(session().userId);
    const data = await apiRequest("/alerts");
    return data.alerts;
  },

  async submit(payload, idempotencyKey) {
    if (isDemo()) return mockApi.submitAlert(session().userId, payload, idempotencyKey);
    const data = await apiRequest("/alerts", {
      method: "POST",
      body: { ...payload, outcome: "accepted" },
      headers: { "Idempotency-Key": idempotencyKey },
    });
    return data.alert;
  },

  async recordCancelled(payload) {
    if (isDemo()) {
      return mockApi.appendAlertRecord(session().userId, {
        ...payload,
        alertId: `LOCAL-${payload.eventId}`,
        outcome: "cancelled",
        notifications: [],
      });
    }
    const data = await apiRequest("/alerts", {
      method: "POST",
      body: { ...payload, outcome: "cancelled" },
      headers: { "Idempotency-Key": payload.eventId },
    });
    return data.alert;
  },
};
