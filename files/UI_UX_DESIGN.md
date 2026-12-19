# UI/UX Design Specification
## Smart Helmet Safety Mobile Application

**Design direction:** Premium automotive dashboard  
**Platform:** Mobile-first Android/iOS  
**Frontend:** HTML, CSS and JavaScript, packaged using Capacitor

---

## 1. Design principles

- **At-a-glance safety:** Connection, helmet status and emergency state must be immediately understandable.
- **High contrast:** Readable outdoors and while stationary in daylight.
- **Clear hierarchy:** Important safety information takes priority over decorative analytics.
- **Low interaction effort:** Large touch targets and short flows.
- **Honest status:** Live, stale, unavailable and simulated readings must look different.
- **Calm premium aesthetic:** Automotive-inspired surfaces, restrained accent colors and clear typography.

The app is not intended to encourage riders to interact with a phone while moving. Critical interactions should be completed before a ride; during a ride, use audio/haptic alerts where supported and avoid distracting visual interactions.

## 2. Visual identity

### Color palette

| Token | Suggested value | Usage |
|---|---|---|
| `--color-bg` | `#0B0F14` | Main dark background |
| `--color-surface` | `#151C24` | Cards and panels |
| `--color-surface-raised` | `#202A35` | Dialogs and elevated panels |
| `--color-text` | `#F4F7FA` | Primary text |
| `--color-muted` | `#9AA8B6` | Secondary text |
| `--color-accent` | `#38BDF8` | Primary actions and active data |
| `--color-success` | `#22C55E` | Normal/safe state |
| `--color-warning` | `#F59E0B` | Warning state |
| `--color-danger` | `#EF4444` | Emergency state |
| `--color-border` | `#2B3744` | Dividers and card borders |

Do not communicate status using color alone; pair color with text and an icon.

### Typography
- Use a modern sans-serif such as Inter or system UI.
- Page title: 24–28 px, semibold.
- Card title: 14–16 px, medium.
- Key sensor value: 26–36 px, semibold with tabular numerals.
- Body: 14–16 px.
- Supporting labels: 12–13 px.
- Maintain readable line height and avoid overly condensed text.

### Shape and spacing
- 8 px spacing base.
- Cards: 16–20 px corner radius.
- Buttons: 12–16 px corner radius and minimum 48 px height.
- Use subtle borders and restrained shadows.
- Keep the primary dashboard content in a single-column mobile layout.

## 3. Navigation structure

Bottom navigation:
1. **Home** – overview and safety status.
2. **Ride** – current ride and ride controls.
3. **History** – previous rides and safety events.
4. **Contacts** – emergency contact management.
5. **Profile** – account, settings and help.

A persistent header area should show the app identity and helmet connection indicator. SOS must be reachable from the dashboard and ride screen without hiding the primary navigation.

## 4. Screen specifications

### 4.1 Splash and onboarding
- Brand mark and Smart Helmet name.
- Short explanation of BLE pairing and emergency features.
- Permission explanations before requesting Bluetooth, location and notification access.
- Do not request all permissions without context.

### 4.2 Login
- User ID field (not only email).
- Password field with show/hide control.
- Login button.
- Forgot password link.
- Create account link.
- Validation and API error messages.
- Optional demo mode for project presentation, clearly labelled.

### 4.3 Registration
Fields:
- Full name.
- Unique user ID.
- Phone number.
- Email.
- Password and confirmation.
- Consent to privacy/emergency-sharing terms.
- Explain that emergency contacts are configured separately.

### 4.4 Dashboard / Home

Recommended hierarchy:
1. Greeting and profile avatar.
2. Helmet connection card: Connected / Disconnected / Reconnecting.
3. Helmet battery card with percentage and last update.
4. Large safety status panel: Normal / Warning / Accident suspected.
5. Live sensor cards:
   - Resultant G-force (g).
   - Acceleration X/Y/Z.
   - Alcohol sensor status/value (clearly labelled as indicative).
   - Helmet-worn IR status.
6. Location preview with source and timestamp.
7. Current ride summary.
8. Quick actions: Connect helmet, Start ride, SOS, Emergency contacts.

Use skeletons during loading and explicit unavailable states when a sensor is not reporting.

### 4.5 Connect helmet
- Bluetooth permission and adapter status.
- Scan button.
- List of discovered compatible devices.
- Device name, identifier and signal strength if available.
- Pair/connect action.
- Connecting, connected, failed and disconnected states.
- Troubleshooting help.
- Show “Demo device” separately from real BLE devices.

### 4.6 Live monitoring
- Prominent connection/data freshness indicator.
- Large G-force/resultant acceleration card.
- X, Y and Z readings with units.
- Helmet-worn status.
- Alcohol sensor status with calibration warning.
- GPS fix status and coordinates.
- Battery percentage and voltage if supported.
- Sensor timestamps.
- Avoid excessive animation; values should update smoothly and remain readable.

### 4.7 Location
- Map occupying most of the screen.
- Current-position marker.
- Location source label: Phone GPS or Helmet GPS.
- Accuracy radius/accuracy text where supported.
- Last updated time.
- No GPS fix and permission-denied states.
- Share-location preview for emergency messages.

### 4.8 Ride screen
Before ride:
- Helmet connection check.
- Helmet-worn status.
- Battery warning if low.
- Start ride button.

During ride:
- Ride duration.
- Distance, only if valid location samples are available.
- Current location status.
- Safety state.
- Large stop/end ride control.
- Minimize distracting content and phone interaction.

After ride:
- Duration, distance and route summary.
- Safety events.
- Save/sync status.

### 4.9 Accident alert
- Full-screen, high-contrast warning.
- Text such as “Possible impact detected”.
- Countdown with large remaining seconds.
- Large “I'm OK – Cancel alert” action.
- “Send emergency alert now” action.
- Display location availability and contact count.
- Use sound/haptics only with appropriate permissions and platform support.
- Avoid claiming the emergency message has been delivered until delivery is confirmed.

### 4.10 SOS
- Clear explanation of what will be shared.
- Confirm action to reduce accidental activation.
- Submit SOS to backend.
- Show submission state and contact notification status.
- Emergency call action opens the device dialer or supported call flow; the app must not silently place calls.

### 4.11 Emergency contacts
- Contact list with name, phone and priority.
- Add/edit/delete contact.
- Validate phone number and country code.
- Explain that contacts may receive emergency messages and location.
- Provide consent/confirmation state where appropriate.

### 4.12 History
- Ride list with date, duration and distance.
- Ride detail with route/map if available.
- Safety event list.
- Filter by date or event type.
- Distinguish synced records from local cached records.

### 4.13 Profile and settings
- User ID and profile details.
- Paired helmet details.
- Alert countdown setting.
- Units and notification preferences.
- Privacy and location-sharing settings.
- Help, troubleshooting and logout.

### 4.14 Hardware diagnostics
- BLE connection and last packet.
- Firmware version.
- Sensor availability.
- GPS fix.
- Battery voltage/percentage.
- Data freshness.
- Diagnostic errors with plain-language explanations.

## 5. Component behavior and states

| Component | States |
|---|---|
| Helmet connection | Connected, connecting, disconnected, permission denied, error |
| Sensor reading | Live, stale, unavailable, invalid, simulated |
| Battery | Normal, low, critical, charging, unavailable |
| GPS | Fix, acquiring, no fix, permission denied, stale |
| Emergency alert | Idle, suspected, countdown, cancelled, submitting, accepted, failed |
| Ride | Not started, active, ending, saved, sync pending |
| API | Loading, success, empty, offline, error |

## 6. Interaction and accessibility

- Use at least 44–48 px touch targets.
- Label every icon-only button for screen readers.
- Use text labels with status colors.
- Support dynamic text sizing where practical.
- Keep forms keyboard-friendly.
- Confirm destructive actions.
- Provide clear error recovery actions.
- Avoid flashing effects for alerts.
- Do not rely on vibration/sound as the only alert channel.

## 7. Responsive behavior

Although the primary target is mobile:
- Design from a 360 px wide viewport upward.
- Support common Android and iPhone screen sizes.
- Respect safe areas, notches and bottom home indicators.
- Use scrollable content rather than shrinking critical values.
- Keep bottom navigation fixed only when it does not obscure content.
- Test portrait first; landscape support is optional.

## 8. Demo mode vs real hardware mode

**Demo mode**
- Uses generated sample sensor readings.
- Shows a persistent “DEMO DATA” label.
- Simulates connect/disconnect and accident events.
- Must never send real emergency messages unless explicitly configured for a test environment.

**Real hardware mode**
- Uses actual BLE notifications from the paired ESP32.
- Shows last received timestamp and connection state.
- Displays unavailable values when the hardware does not provide them.
- Uses backend APIs for accounts, contacts, ride history and emergency notification requests.

## 9. UX copy examples

- Connected: “Helmet connected”
- Disconnected: “Helmet disconnected – reconnect before riding”
- Stale telemetry: “No new sensor data. Last update 18 seconds ago.”
- GPS unavailable: “Waiting for GPS fix”
- Battery unavailable: “Battery data not provided by helmet”
- Demo mode: “DEMO DATA – not connected to a real helmet”
- Alert: “Possible impact detected. Are you safe?”
- API accepted: “Emergency request submitted”
- Delivery pending: “Contact notification status is pending”

## 10. Design review checklist

- [ ] Connection state is visible on the home screen.
- [ ] Live and simulated readings are unmistakably different.
- [ ] Sensor values always include units.
- [ ] Location source and timestamp are shown.
- [ ] Battery percentage is not fabricated.
- [ ] Accident alert has a clear cancellation action.
- [ ] SOS requires deliberate activation.
- [ ] SMS submission and delivery are not conflated.
- [ ] Touch targets and contrast are accessible.
- [ ] The UI discourages phone interaction while riding.
