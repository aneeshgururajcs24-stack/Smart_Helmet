# Technical Requirements Document (TRD)
## Smart Helmet Safety Mobile Application

**Version:** 1.0  
**Frontend baseline:** HTML, CSS, JavaScript + Capacitor  
**Communication:** Bluetooth Low Energy (BLE) to ESP32; HTTPS REST API to backend

---

## 1. Recommended technology stack

### Mobile frontend
- HTML5 for semantic screen structure.
- CSS3 for responsive layouts, design tokens, themes and animations.
- Vanilla JavaScript with ES modules for application logic.
- Capacitor to package the web frontend as native Android/iOS applications.
- A maintained Capacitor-compatible BLE plugin for scanning, connecting, reading notifications and writing commands.
- Native secure-storage plugin for authentication tokens.
- Native geolocation plugin where phone location is required.
- A mapping SDK or map deep-link integration, selected during implementation.

**Why not browser-only Web Bluetooth?** Browser Web Bluetooth is not consistently available across mobile platforms, especially iOS. A native wrapper with a BLE plugin is the recommended route for a cross-platform mobile target.

### Backend (separate service)
Recommended beginner-friendly option:
- Node.js + Express REST API.
- MongoDB with Mongoose, or PostgreSQL with a relational ORM.
- HTTPS.
- JWT access tokens with refresh-token rotation, or secure server sessions.
- SMS provider integration (provider selected based on deployment country, pricing and compliance).
- Optional push notifications using Firebase Cloud Messaging / Apple Push Notification service.

The frontend can be developed first against mock API responses, then connected to the real API. The backend is not replaced by local storage.

### Database choice
**MongoDB** is a reasonable fit for flexible sensor-event and ride documents. **PostgreSQL** is preferable if strict relational integrity and reporting are priorities. Choose one for the initial implementation; do not build duplicate persistence layers without a requirement.

## 2. System architecture

```text
[Helmet Sensors]
 MPU6050 / G-force / MQ-3 / IR / NEO-6M / Battery monitor
        |
        v
[ESP32 Firmware]
 Sensor sampling, filtering, calibrated thresholds,
 event classification, BLE GATT server
        |
        | Bluetooth Low Energy
        v
[Capacitor Mobile App]
 BLE adapter -> packet parser -> application state -> UI
        |
        | HTTPS REST API
        v
[Backend API]
 Authentication, contacts, rides, events, notification orchestration
        |
        +----> [Database]
        |
        +----> [SMS provider / Push provider]
```

### Responsibility boundaries
- **ESP32:** sensor acquisition, basic filtering, timestamping, device-side safety event detection and BLE transmission.
- **Mobile app:** pairing, live display, alert countdown, user cancellation, manual SOS, location acquisition, API submission and user experience.
- **Backend:** account and contact persistence, authorization, event audit trail, SMS/push orchestration and delivery status.
- **Database:** durable storage of users, devices, contacts, rides and safety events.

The primary accident classifier should run on the ESP32 so a phone UI delay does not determine whether the helmet recognizes a potential impact. The app may perform secondary validation and presentation, but must not silently replace firmware safety logic.

## 3. Hardware-to-app data contract

The firmware and app team must agree on a versioned BLE payload before implementation. Suggested JSON representation for prototyping:

```json
{
  "version": 1,
  "deviceId": "HELMET-001",
  "timestamp": "2026-12-14T09:30:00Z",
  "helmetWorn": true,
  "acceleration": {
    "x": 0.12,
    "y": -0.08,
    "z": 1.02,
    "unit": "g",
    "resultantG": 1.03
  },
  "alcohol": {
    "raw": 318,
    "status": "normal",
    "unit": "adc"
  },
  "gps": {
    "valid": true,
    "latitude": 12.9716,
    "longitude": 77.5946,
    "accuracyM": 8,
    "speedKph": 24.5
  },
  "battery": {
    "percent": 82,
    "voltageV": 3.91,
    "charging": false
  },
  "event": {
    "type": "none",
    "eventId": null
  }
}
```

This is an illustrative contract, not a claim about the current firmware. Agree exact field names, units, scaling, encoding and update rates with the ESP32 implementation.

### Suggested BLE GATT layout
Use a custom 128-bit service UUID and characteristics agreed by firmware and app developers.

| Characteristic | Direction | Purpose |
|---|---|---|
| Telemetry | ESP32 → app, notify | Periodic sensor/device readings |
| Safety event | ESP32 → app, notify | Accident-suspected, helmet removed, warnings |
| Device info | ESP32 → app, read | Device ID, firmware version, capabilities |
| Control | App → ESP32, write | Start/stop ride marker, acknowledge/cancel event if firmware supports it |
| Configuration | App ↔ ESP32 | Approved settings only; protect writes |

For production, a compact binary payload may be more efficient than JSON notifications. Define byte order, scaling factors, schema version, checksum and packet length. Do not assume the example UUIDs or JSON payload are already implemented.

### Sensor notes
- **MPU6050:** provides accelerometer and gyroscope measurements. Convert calibrated acceleration to g and document whether gravity is included.
- **G-force:** clarify whether this is a separate sensor or a value calculated from MPU6050 acceleration. Avoid double-counting.
- **MQ-3:** requires warm-up and calibration; raw ADC values are not automatically a reliable blood-alcohol concentration. Use cautious, non-diagnostic wording.
- **IR sensor:** can provide a helmet-worn indication, depending on mounting and calibration.
- **NEO-6M:** requires satellite fix; include validity, timestamp and accuracy/quality information. GPS data is forwarded by ESP32 over BLE.
- **Battery:** ESP32 cannot infer battery percentage without a measurement path. Add a suitable voltage divider with protected ADC design or a fuel-gauge IC; calibrate percentage against the actual battery chemistry and load curve.

## 4. Frontend application modules

```text
src/
  app/
    app.js
    router.js
    state.js
  components/
    bottom-nav.js
    status-chip.js
    sensor-card.js
    alert-modal.js
    loading-state.js
  pages/
    login/
    register/
    forgot-password/
    dashboard/
    device-connect/
    live-monitor/
    location/
    ride/
    history/
    contacts/
    notifications/
    profile/
    settings/
  services/
    ble/
      ble-manager.js
      ble-protocol.js
      ble-config.js
    api/
      api-client.js
      auth-service.js
      ride-service.js
      contact-service.js
      alert-service.js
    location/
      location-service.js
    storage/
      secure-storage.js
      cache-service.js
  styles/
    tokens.css
    base.css
    layout.css
    components.css
    pages.css
  utils/
    validators.js
    formatters.js
    time.js
  mock/
    mock-ble.js
    mock-api.js
```

## 5. BLE connection lifecycle

1. Check platform and BLE permissions.
2. Ask the rider to enable Bluetooth if disabled.
3. Scan for devices advertising the configured service UUID.
4. Display matching devices and let the rider select one.
5. Connect and discover services/characteristics.
6. Subscribe to telemetry and safety-event notifications.
7. Parse and validate each packet.
8. Update application state and UI.
9. Track last packet time and mark readings stale after a configured timeout.
10. Handle disconnect, permission loss and app lifecycle changes.
11. Offer reconnect and explicit disconnect controls.

Do not repeatedly scan in the background without a user-visible reason. Background BLE behavior differs by operating system and must be implemented and tested natively.

## 6. Accident alert logic and event flow

Recommended event sequence:
1. ESP32 samples sensors and filters noise.
2. Firmware evaluates a calibrated multi-signal rule or validated classifier.
3. ESP32 emits a unique `ACCIDENT_SUSPECTED` event with timestamp and event ID.
4. App displays a high-priority alert and starts a configurable countdown.
5. Rider can cancel/confirm safe state.
6. If not cancelled, app submits the event and latest valid location to the API.
7. Backend validates user/device ownership, stores the event and requests SMS/push delivery.
8. App displays API acceptance and subsequent provider status separately.

Suggested event payload:

```json
{
  "eventId": "evt-unique-id",
  "deviceId": "HELMET-001",
  "type": "ACCIDENT_SUSPECTED",
  "occurredAt": "2026-12-14T09:30:00Z",
  "sensorSnapshot": {
    "resultantG": 3.2
  },
  "location": {
    "source": "helmet-gps",
    "latitude": 12.9716,
    "longitude": 77.5946,
    "accuracyM": 8,
    "capturedAt": "2026-12-14T09:29:58Z"
  }
}
```

Do not hard-code a universal G-force threshold. Thresholds depend on sensor mounting, sampling rate, filtering, helmet mechanics and real-world validation. A fall/impact classifier should consider acceleration, angular velocity, duration, orientation change and post-event motion, then be tested for false positives and false negatives.

**Critical limitation:** If the phone is disconnected, powered off, out of network coverage or the app is unable to run, a BLE-only helmet cannot independently send an SMS through the phone. Consider an onboard cellular module or another communication path if independent emergency transmission is a product requirement. At minimum, design a local buzzer/LED warning and document the limitation.

## 7. REST API contract (proposed)

Base path: `/api/v1`

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Authenticate user ID and password |
| POST | `/auth/forgot-password` | Start recovery |
| POST | `/auth/refresh` | Refresh session |
| GET | `/users/me` | Fetch profile |
| PATCH | `/users/me` | Update profile |
| GET | `/devices` | List user's paired/registered devices |
| POST | `/devices` | Register device |
| GET | `/contacts` | List emergency contacts |
| POST | `/contacts` | Add contact |
| PATCH | `/contacts/{id}` | Update contact |
| DELETE | `/contacts/{id}` | Delete contact |
| POST | `/rides` | Start/create ride |
| PATCH | `/rides/{id}` | Update/end ride |
| GET | `/rides` | List ride history |
| GET | `/rides/{id}` | Ride details |
| POST | `/alerts` | Submit SOS/accident event |
| GET | `/alerts` | Alert history |
| GET | `/alerts/{id}` | Alert and notification status |

### Authentication example

Request:
```json
{
  "userId": "rider123",
  "password": "example-password"
}
```

Response (illustrative):
```json
{
  "user": {
    "id": "user-id",
    "userId": "rider123",
    "name": "Rider"
  },
  "accessToken": "token",
  "refreshToken": "token"
}
```

The real backend must hash passwords, validate input, rate-limit login/recovery and securely manage tokens. Never ship the illustrative tokens or credentials.

### Alert API response
Return an alert ID and a clear state such as `accepted` or `rejected`. Provider delivery status should be updated asynchronously, for example `queued`, `sent`, `delivered` or `failed`, only when the SMS provider reports it.

## 8. Data model proposal

Collections/tables:
- `users`: user ID, name, email, phone, password hash, created/updated timestamps.
- `devices`: owner, device ID, BLE identity, firmware version, registration state.
- `emergency_contacts`: owner, contact name, phone, priority, consent status.
- `rides`: owner, device, start/end times, distance, duration, summary.
- `ride_locations`: ride, timestamp, latitude, longitude, accuracy (retention-controlled).
- `sensor_events`: device, event type, timestamp, summarized readings.
- `alerts`: owner, device, event, location snapshot, cancellation state, API/provider status.
- `notification_attempts`: alert, destination contact, provider reference, status and timestamps.

Do not store every high-frequency sensor sample indefinitely by default. Prefer on-device live display and store summaries/events unless a clear analytics requirement and retention policy justify raw telemetry.

## 9. Local data and offline behavior

- Use local storage only for non-sensitive preferences and demo data.
- Use secure native storage for authentication credentials/tokens.
- Cache recent rides and contacts only as appropriate; define logout cleanup.
- Clearly mark cached data and its last-sync timestamp.
- Queue only idempotent, safe operations for retry.
- Use unique event IDs and API idempotency keys to prevent duplicate emergency notifications.
- Demo mode must use a separate mock data source and visible “DEMO DATA” indicator.

## 10. Security and privacy

- HTTPS for all API traffic.
- Authentication and authorization on every protected API endpoint.
- Validate device ownership before accepting device events.
- BLE pairing/bonding and authenticated control writes where supported.
- Do not expose secrets, SMS API keys or database credentials in frontend code.
- Store minimal location data and define retention/deletion controls.
- Ask permission before location access and explain emergency sharing.
- Protect emergency contact details and obtain appropriate consent.
- Log security-relevant events without logging passwords or tokens.

## 11. Testing plan

### Unit tests
- BLE packet parser and schema validation.
- G-force display calculations and units.
- Stale-data detection.
- API error handling and input validation.
- Accident countdown and cancel behavior.
- Location validity/source handling.

### Integration tests
- ESP32 BLE notifications to app.
- BLE disconnect/reconnect.
- Login and token expiry.
- Contact CRUD.
- Accident event submission and duplicate prevention.
- SMS provider status callback through backend.

### Device tests
- Real Android phones across supported OS versions.
- iOS devices if iOS support is in scope.
- Bluetooth disabled, denied permissions and interrupted connection.
- App foreground/background and screen-lock scenarios.
- GPS no-fix and low-accuracy cases.
- Low battery and sensor failure cases.

### Safety validation
Test with controlled, safe laboratory simulations and instrumented test fixtures. Do not conduct dangerous road tests to tune thresholds. Validate false positives and false negatives before making safety claims.

## 12. Build and release

1. Build and test the web frontend in a browser using mock data.
2. Add Capacitor and create Android/iOS projects.
3. Integrate and test the native BLE plugin on physical devices.
4. Connect the app to a development REST API.
5. Configure permissions, privacy disclosures and secure storage.
6. Run hardware-in-the-loop tests with ESP32 firmware.
7. Conduct safety, reliability and privacy reviews before any public release.
