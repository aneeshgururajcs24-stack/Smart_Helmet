import * as mockApi from "../../mock/mock-api.js";
import { apiRequest } from "./api-client.js";
import { getState } from "../../app/state.js";

const session = () => getState().session;
const isDemo = () => Boolean(session()?.demo);

export const contactService = {
  async list() {
    if (isDemo()) return mockApi.listContacts(session().userId);
    const data = await apiRequest("/contacts");
    return data.contacts;
  },

  async save(contact) {
    if (isDemo()) return mockApi.saveContact(session().userId, contact);
    const payload = {
      name: contact.name,
      phone: contact.phone,
      relation: contact.relation,
      priority: contact.priority,
      consent: contact.consent,
    };
    if (contact.id) {
      const data = await apiRequest(`/contacts/${contact.id}`, { method: "PATCH", body: payload });
      return data.contact;
    }
    const data = await apiRequest("/contacts", { method: "POST", body: payload });
    return data.contact;
  },

  async remove(id) {
    if (isDemo()) return mockApi.deleteContact(session().userId, id);
    await apiRequest(`/contacts/${id}`, { method: "DELETE" });
  },
};
