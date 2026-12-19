// Emergency notification orchestration (TRD section 2 & 7).
// Plug your chosen SMS gateway (Twilio, Fast2SMS, MSG91) or FCM push logic in here.
// Until an SMS provider key is configured in .env, every attempt is honestly marked
// "provider_not_configured" — never faked as "sent" or "delivered".

export async function dispatchEmergencyNotifications({ contacts }) {
  const now = new Date();
  const providerConfigured = Boolean(process.env.SMS_API_KEY);

  if (!providerConfigured) {
    return contacts.map((contact) => ({
      contactId: contact._id.toString(),
      name: contact.name,
      status: "provider_not_configured",
      providerRef: null,
      updatedAt: now,
    }));
  }

  // Future provider call (e.g. Twilio / Fast2SMS / MSG91) goes here,
  // returning "queued" until the provider's delivery webhook reports "delivered".
  return contacts.map((contact) => ({
    contactId: contact._id.toString(),
    name: contact.name,
    status: "queued",
    providerRef: null,
    updatedAt: now,
  }));
}
