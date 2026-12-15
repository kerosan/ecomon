# EcoFlow Monitor (ecomon)

Local, cloud-free web dashboard for monitoring EcoFlow power stations over **Web Bluetooth**. Track grid voltage, power outages, input/output wattage, and battery telemetry directly in your browser.

🔗 **Live Demo:** https://kerosan.github.io/ecomon

![EcoFlow Monitor Dashboard](./public/ecomon.png)

## Features

- **100% Local & Cloud-Free:** Connects directly to your station via Bluetooth Low Energy (BLE) without relying on EcoFlow cloud servers.
- **Grid Outage Detection:** Monitors real-time AC input voltage (`inv_in_vol`) to detect mains power presence even when the battery is at 100% and charging draw is `0 W`.
- **Live Telemetry:** Displays battery percentage, solar/AC input watts, AC output wattage, inverter status, and raw BLE packet diagnostics.

## Browser Requirements

This app uses the **Web Bluetooth API**. Please use a supported browser over HTTPS (or `localhost`):
- ✅ Google Chrome, Microsoft Edge, Brave, Opera (Desktop & Android)
- ❌ Safari and Firefox are not supported

## How to Find Your EcoFlow User ID

To connect via Bluetooth without disrupting your official mobile app session, provide your numeric **User ID**:

1. Sign in on the official EcoFlow portal in your browser.
2. Open DevTools (`F12` or `Ctrl + Shift + I` / `Cmd + Option + I`).
3. Navigate to **Application** (Chrome/Edge) or **Storage** (Firefox) -> **Cookies**.
4. Locate the **`ef_uid`** cookie and copy its numeric value.

> **Note:** Connecting over BLE binds the entered User ID to the power station. Always use your own `ef_uid` to keep the official mobile app working properly.

## Local Development

Install dependencies and start the dev server using [Bun](https://bun.sh) (or `npm`/`pnpm`):

```bash
bun install
bun dev
```

Open `http://localhost:3000` in a Chromium-based browser.

### Building for GitHub Pages

To generate a static bundle into the `docs` directory:

```bash
bun run build:pages
```