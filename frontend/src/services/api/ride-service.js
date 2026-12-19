import * as mockApi from "../../mock/mock-api.js";
import { apiRequest } from "./api-client.js";
import { sampleRides } from "../../mock/mock-data.js";
import { getState } from "../../app/state.js";

const session = () => getState().session;
const isDemo = () => Boolean(session()?.demo);

export const rideService = {
  async list() {
    if (isDemo()) return mockApi.listRides(session().userId);
    const data = await apiRequest("/rides");
    return data.rides;
  },

  async save(ride) {
    if (isDemo()) return mockApi.saveRide(session().userId, ride);
    const data = await apiRequest("/rides", { method: "POST", body: ride });
    return data.ride;
  },

  async remove(id) {
    if (isDemo()) return mockApi.deleteRide(session().userId, id);
    await apiRequest(`/rides/${id}`, { method: "DELETE" });
  },

  async loadSamples() {
    for (const ride of sampleRides()) {
      await this.save(ride);
    }
  },
};
