# Product Requirements Document (PRD)
## Smart Helmet Safety Mobile Application

**Version:** 1.0  
**Status:** Requirements baseline  
**Product type:** IoT-connected mobile application  
**Primary users:** Individual two-wheeler riders

---

## 1. Product overview

The Smart Helmet Safety System combines helmet-mounted sensors, an ESP32 controller, a mobile application and a backend service. The helmet monitors safety-related conditions and transmits readings to the rider's phone over Bluetooth Low Energy (BLE). The mobile app presents live status and coordinates emergency workflows. A backend stores account and ride information and sends messages to emergency contacts.

The mobile application will be built with HTML, CSS and JavaScript and packaged for mobile devices using Capacitor. Native BLE access will be provided by a compatible Capacitor BLE plugin.

## 2. Problem statement

A rider may be unable to call for help after a serious accident. The system aims to detect potentially dangerous events, make it easy to request help, and share the rider's latest available location with chosen emergency contacts.

## 3. Goals

- Provide a clear view of helmet connection and safety status.
- Display live sensor readings received from the ESP32 over BLE.
- Show the rider's current GPS location when phone location permission is granted, and show helmet GPS coordinates when supplied by the ESP32.
- Display helmet battery level when the hardware provides a valid battery measurement.
- Support account login, registration and password recovery.
- Allow riders to manage emergency contacts.
- Provide an SOS workflow and an accident-alert countdown.
- Maintain ride history, riding statistics and alert history.
- Present a professional, premium automotive dashboard interface.

## 4. Non-goals and boundaries

- The first deliverable is the mobile frontend and its integration contracts, not finished firmware or a deployed backend.
- The frontend must not claim that simulated readings are real hardware readings.
- The app cannot guarantee accident detection, SMS delivery, emergency-service response or continuous location tracking.
- Alcohol sensing is an advisory safety feature; it must not be represented as a certified impairment test.
- The app does not directly control a motorcycle ignition unless a separately engineered, tested and legally compliant hardware system is added.

## 5. Target user and primary use case

**Primary persona:** A rider who owns a compatible Smart Helmet and pairs it with their phone before a ride.

**Typical journey:**
1. Register or log in using a user ID and password.
2. Add emergency contacts and grant relevant permissions.
3. Pair with the helmet over BLE.
4. Check helmet connection, battery, sensor and GPS status.
5. Start a ride.
6. Monitor live readings and ride information.
7. If an accident is suspected, review an alert and cancel it if safe to do so.
8. If not cancelled, send an emergency event with the latest available location to the backend for notification delivery.

## 6. Functional requirements

### 6.1 Authentication and profile
- Login using user ID and password.
- Registration with user ID, name, phone number, email and password.
- Forgot-password flow using a backend-supported verification method.
- Logout and session-expiry handling.
- Profile editing and account settings.
- Never store plaintext passwords in local storage.

### 6.2 Helmet pairing and connection
- Scan for compatible BLE devices.
- Show discovered device name and identifier.
- Connect, disconnect and reconnect.
- Show connection state, last-seen time and data freshness.
- Show permission and troubleshooting guidance.
- Identify the helmet using a configured BLE service and characteristic UUID contract.
- Clearly distinguish demo/simulated mode from connected hardware mode.

### 6.3 Dashboard
- Helmet connection state.
- Helmet battery percentage, if measured and transmitted by hardware.
- Live acceleration/G-force values and orientation information supported by firmware.
- Alcohol sensor status/value with calibration and warning context.
- Helmet-worn status from the IR sensor.
- GPS coordinates, location accuracy and last update time.
- Emergency status and current ride status.
- Quick access to SOS, contacts, ride history and settings.

### 6.4 Live monitoring
- Display timestamped readings from BLE.
- Show X, Y and Z acceleration and calculated resultant acceleration where supported.
- Show sensor status as normal, warning, unavailable or stale.
- Use a configurable display refresh rate appropriate to the BLE payload.
- Handle missing, malformed, delayed and out-of-range readings gracefully.
- Do not treat raw acceleration magnitude alone as a reliable crash classifier.

### 6.5 Accident alert and emergency workflow
- Receive an accident-suspected event from the ESP32 or run a clearly labelled prototype rule in demo mode.
- Display a prominent alert with a configurable cancellation countdown.
- Provide an accessible “I'm OK / Cancel alert” action.
- If not cancelled, submit an emergency event to the backend.
- Include event timestamp, user/device identifiers and latest available coordinates.
- Show submission and delivery status separately; API acceptance is not proof that an SMS was delivered.
- Provide manual SOS at all times while the app is usable.
- Provide emergency-call interface using the phone's supported dialer flow; require user confirmation where platform rules require it.
- Show emergency contacts and notification status.

### 6.6 Location
- Request location permission with an explanation.
- Display phone GPS location when permitted.
- Display helmet GPS location from NEO-6M data when the ESP32 forwards it.
- Identify the source of the location and its timestamp.
- Show accuracy/validity and handle GPS no-fix conditions.
- Provide a map view and a location-sharing preview.
- Do not imply background tracking is active unless the required native permissions and platform configuration are implemented.

### 6.7 Battery and hardware status
- Display battery percentage only when the hardware reports a measured/estimated value.
- Show charging/low-battery states if provided by firmware.
- Show sensor availability and hardware diagnostics.
- If the ESP32 has no battery-monitoring circuit or fuel-gauge IC, report battery percentage as unavailable rather than inventing it.

### 6.8 Rides, statistics and history
- Start and stop a ride manually.
- Show elapsed time, distance when valid location samples are available, and ride route where implemented.
- Store ride summaries through the API and cache recent UI data locally.
- Show historical rides, alerts and safety events.
- Present charts for ride duration, distance and event counts.

### 6.9 Emergency contacts and notifications
- Add, edit and delete contacts.
- Validate contact name and phone number.
- Allow the rider to choose notification order or primary contact if supported by backend.
- Preview the message content and shared location.
- Show pending, accepted, sent, delivered or failed states only when supported by provider callbacks.
- Obtain consent from contacts and explain what data may be shared.

### 6.10 Additional features
- Weather and road-safety information through an optional external API.
- Battery charging reminders.
- Helmet maintenance reminders.
- Ride statistics and safety summaries.
- Settings for units, alert countdown and notification preferences.

## 7. Non-functional requirements

- Responsive mobile-first layout with accessible touch targets.
- Clear contrast and readable typography in daylight and dark environments.
- BLE connection and data parsing must recover from transient disconnects.
- API calls must use HTTPS in production.
- Authentication tokens must be stored using secure native storage, not plaintext local storage.
- Minimize collection and retention of location and personal data.
- Provide loading, empty, error, offline and permission-denied states.
- Avoid excessive battery consumption from polling or high-frequency UI rendering.
- Support a demo mode for development and presentations.

## 8. Screens and navigation

1. Splash / onboarding
2. Login
3. Registration
4. Forgot password
5. Home dashboard
6. Connect helmet / BLE device scanner
7. Live monitoring
8. Map / live location
9. Ride in progress
10. Ride history and ride details
11. Accident alert / countdown
12. SOS confirmation
13. Emergency contacts
14. Notifications and alert history
15. Profile and settings
16. Hardware diagnostics / sensor status

Bottom navigation recommendation: **Home, Ride, History, Contacts, Profile**. Connection status should remain visible on the dashboard and accessible from the header.

## 9. Acceptance criteria

- A user can register, log in and log out against a configured API.
- A user can scan, connect and disconnect from a compatible BLE helmet on supported devices.
- The dashboard distinguishes live BLE data, cached data and simulated data.
- Valid incoming sensor messages update the appropriate UI values.
- Stale or malformed readings are visibly handled.
- The app can display location from the phone or helmet and labels its source.
- An accident event displays a countdown and can be cancelled.
- A non-cancelled event is submitted to the backend and its response is shown.
- Emergency contacts can be managed through the API.
- Ride and alert history can be displayed.
- The application remains usable in demo mode without hardware or backend, with all simulated content labelled.

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| BLE permissions/platform differences | Use a native BLE plugin; test on real Android and iOS devices early. |
| False accident alerts | Use calibrated, multi-signal firmware logic, a cancellation window and field testing. |
| Missed event if phone disconnects | Consider local hardware alarm and a separately designed cellular communication path; do not promise remote SMS without a phone/network path. |
| GPS unavailable indoors | Show no-fix state and last valid location with timestamp. |
| Battery percentage inaccurate | Add a voltage divider/fuel gauge and calibrate battery mapping. |
| SMS provider delay/failure | Track provider status and show failure; provide retry/escalation policy. |
| Alcohol sensor drift | Warm-up, calibration and environmental compensation; present as indicative only. |

## 11. Success measures

- Successful pairing rate on supported test devices.
- Percentage of valid sensor packets parsed correctly.
- Time from a test accident event to visible in-app alert.
- Successful emergency API submission rate in controlled tests.
- Accuracy and freshness of displayed location.
- Crash-free app sessions and successful authentication flows.
- User ability to complete pairing and add contacts without assistance.

## 12. Open decisions before implementation

- Final ESP32 BLE service/characteristic UUIDs and packet format.
- Whether accident classification runs on ESP32, app, or both (recommended: primary decision on ESP32).
- Battery measurement circuit and calibration.
- Exact backend framework and database.
- SMS/push provider and delivery callbacks.
- Emergency countdown duration and escalation policy.
- Supported minimum Android/iOS versions and tested phone models.
- Whether the app must support background BLE monitoring; this requires platform-specific engineering and testing.
