"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EcoFlowConnection } from "@/lib/ecoflow-protocol/connection";
import {
  PARAM_LABELS,
  PARAM_UNITS,
} from "@/lib/ecoflow-protocol/constants";
import type {
  ConnectionState,
  DeviceInfo,
  LogEntry,
  TelemetryData,
} from "@/lib/ecoflow-protocol/types";
import styles from "./monitor.module.css";

const DEFAULT_USER_ID = "0000000000000000";
const MODEL_OPTIONS = [
  "Auto",
  "River 2",
  "River 2 Max",
  "River 2 Pro",
  "River 3",
  "River 3 Plus",
  "River 3 Max",
  "Delta 2",
  "Delta 2 Max",
  "Delta 3",
  "Delta 3 Plus",
  "Delta Pro 3",
  "Smart Home Panel 2",
  "Delta Pro Ultra",
] as const;

function pickNumber(data: TelemetryData, names: string[]) {
  for (const name of names) {
    const value = data[name];
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }
  return null;
}

function formatTelemetryValue(name: string, value: string | number) {
  if (typeof value === "string") return value;

  const unit = PARAM_UNITS[name];
  if (unit === "mV") return `${(value / 1000).toFixed(1)} V`;
  if (unit === "mA") return `${(value / 1000).toFixed(2)} A`;
  if (unit) return `${value} ${unit}`;
  return String(value);
}

function formatLogTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export default function EcoFlowMonitor() {
  const connectionRef = useRef<EcoFlowConnection | null>(null);
  const logsContainerRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef(true);
  const [connectionState, setConnectionState] =
    useState<ConnectionState>("disconnected");
  const [telemetry, setTelemetry] = useState<TelemetryData>({});
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [serial, setSerial] = useState("");
  const [model, setModel] = useState("Auto");
  const [userId, setUserId] = useState("");
  const [threshold, setThreshold] = useState(110); // TODO  
  const [error, setError] = useState<string | null>(null);
  const [browserSupported, setBrowserSupported] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<number | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [logsCopied, setLogsCopied] = useState(false);
  const [logsOpen, setLogsOpen] = useState(false);

  useEffect(() => {
    setBrowserSupported("bluetooth" in navigator);

    const connection = new EcoFlowConnection({
      onStateChange: (state) => {
        setConnectionState(state);
        if (state === "connected") setLogsOpen(false);
      },
      onTelemetry: (data) => {
        setTelemetry((current) => ({ ...current, ...data }));
        setLastUpdate(Date.now());
      },
      onLog: (entry) =>
        setLogs((current) => [...current, entry].slice(-200)),
      onRawPacket: () => undefined,
      onDeviceInfo: setDeviceInfo,
    });

    connectionRef.current = connection;

    return () => {
      void connection.disconnect();
      connectionRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!logsOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLogsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [logsOpen]);

  useEffect(() => {
    if (!logsOpen) {
      shouldAutoScrollRef.current = true;
      return;
    }

    const container = logsContainerRef.current;
    if (!container || !shouldAutoScrollRef.current) return;
    container.scrollTop = container.scrollHeight;
  }, [logs, logsOpen]);

  const gridPower = pickNumber(telemetry, [
    "watts_in_sum",
    "inv_input_watts",
    "inputWatts",
    "grid_watts",
  ]);
  const gridVoltage = pickNumber(telemetry, [
    "acInVol",
    "grid_voltage",
    "ac_in_vol",
    "inputVol",
  ]);
  // const inputVoltageMillivolts = pickNumber(telemetry, ["inv_input_vol"]);
  const inputVoltageMillivolts = pickNumber(telemetry, ["inv_in_vol"]);

  const resolvedGridVoltage =
    gridVoltage ?? (inputVoltageMillivolts !== null
      ? inputVoltageMillivolts / 1000
      : null);
  const outputVoltage = pickNumber(telemetry, ["inv_out_vol"]);
  const gridOnline =
    resolvedGridVoltage === null
      ? null
      : resolvedGridVoltage > threshold;

  const telemetryEntries = useMemo(
    () =>
      Object.entries(telemetry).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    [telemetry],
  );

  async function autoSearch() {
    const connection = connectionRef.current;
    if (!connection) return;

    setError(null);
    setTelemetry({});
    setLastUpdate(null);
    setIsSearching(true);
    shouldAutoScrollRef.current = true;
    setLogsOpen(true);
    connection.setUserId(userId.trim() || DEFAULT_USER_ID);
    connection.setSerialOverride(serial.trim());
    connection.setModelOverride(model === "Auto" ? "" : model);

    try {
      const device = await connection.findDevice();
      await connection.connect(device);
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        return;
      }
      setError(
        caught instanceof Error
          ? caught.message
          : "Failed to connect to the EcoFlow device.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  async function disconnect() {
    setError(null);
    setIsSearching(false);
    await connectionRef.current?.disconnect();
  }

  async function copyLogs() {
    const text = logs
      .map((entry) => {
        const data = entry.data ? `\n${entry.data}` : "";
        return `${formatLogTime(entry.timestamp)} ${entry.message}${data}`;
      })
      .join("\n");

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard API unavailable");
      }
      setLogsCopied(true);
      setTimeout(() => setLogsCopied(false), 1600);
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        textarea.style.pointerEvents = "none";
        const parent = logsContainerRef.current ?? document.body;
        parent.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const copied = document.execCommand("copy");
        parent.removeChild(textarea);
        if (!copied) {
          throw new Error("execCommand copy failed");
        }
        setLogsCopied(true);
        setTimeout(() => setLogsCopied(false), 1600);
      } catch (caught) {
        setError(
          caught instanceof Error
            ? `Failed to copy logs: ${caught.message}`
            : "Failed to copy logs",
        );
      }
    }
  }

  function clearLogs() {
    setLogs([]);
    setLogsCopied(false);
    shouldAutoScrollRef.current = true;
  }

  function handleLogsScroll() {
    const container = logsContainerRef.current;
    if (!container) return;
    const distanceToBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceToBottom <= 48;
  }

  const isConnected = connectionState === "connected";
  const isBusy =
    isSearching ||
    connectionState === "connecting" ||
    connectionState === "negotiating";

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>LOCAL BLUETOOTH MONITOR</p>
          <h1>EcoFlow Monitor</h1>
          <p className={styles.subtitle}>
            Grid power, voltage, and available station telemetry — without the cloud.
          </p>
        </div>
        <div className={styles.headerActions}>
          {logs.length > 0 && (
            <button
              className={styles.logsButton}
              type="button"
              onClick={() => setLogsOpen(true)}
            >
              Logs
            </button>
          )}
          <span
            className={`${styles.connectionBadge} ${
              isConnected ? styles.connected : ""
            }`}
          >
            {isConnected
              ? "Connected"
              : isSearching
                ? "Searching..."
              : isBusy
                ? "Connecting..."
                : "Not Connected"}
          </span>
        </div>
      </header>

      <section className={styles.panel}>
        <form
          className={styles.controls}
          autoComplete="on"
          onSubmit={(event) => {
            event.preventDefault();
            void autoSearch();
          }}
        >
          <label>
            Serial Number
            <input
              id="ecoflow-serial"
              name="serialNumber"
              value={serial}
              onChange={(event) => setSerial(event.target.value)}
              placeholder="e.g., R631ZE1AWH550256"
              autoComplete="on"
              autoCapitalize="characters"
              spellCheck={false}
              disabled={isBusy}
            />
          </label>
          <label>
            User ID ({DEFAULT_USER_ID})
            <input
              name="userId"
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
              placeholder={DEFAULT_USER_ID}
              autoComplete="on"
              disabled={isBusy}
            />
          </label>
          <label>
            Model
            <select
              name="model"
              value={model}
              onChange={(event) => setModel(event.target.value)}
              autoComplete="on"
              disabled={isBusy}
            >
              {MODEL_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          
          {/* <label>
            Grid Threshold, V
            <input
              name="gridThreshold"
              type="number"
              min="1"
              max="300"
              value={threshold}
              onChange={(event) => setThreshold(Number(event.target.value))}
              autoComplete="on"
            />
          </label> */}
          <div className={styles.actions}>
            <button
              className={styles.primary}
              type="submit"
              disabled={!browserSupported || isBusy || isConnected}
            >
              {isSearching ? "Searching..." : "Auto Search"}
            </button>
            <button
              className={styles.secondary}
              type="button"
              onClick={disconnect}
              disabled={!isConnected && !isBusy}
            >
              Disconnect
            </button>
          </div>
        </form>

        {!browserSupported && (
          <p className={styles.error}>
            Web Bluetooth is not available. Please open the page in Chrome or Edge.
          </p>
        )}
        {error && <p className={styles.error}>{error}</p>}

        <p className={styles.notice}>
          Auto Search will open the list of Bluetooth devices. Select the EcoFlow station,
          and then the connection will start automatically.
        </p>
        <p className={styles.notice}>
          If the BLE name is not recognized correctly, select the model manually. For Delta 2
          Max needed is the full serial number from the station's label.
        </p>
        <p className={styles.notice}>
          Connecting may bind the user ID to the station.
          This may temporarily affect the official EcoFlow application.
        </p>
      </section>

      <section className={styles.cards}>
        <article className={styles.card}>
          <p className={styles.cardLabel}>Grid Power</p>
          <strong className={styles.value}>
            {gridPower === null ? "—" : `${gridPower} W`}
          </strong>
          <span className={styles.hint}>
            {gridPower === null
              ? "Grid power data not received"
              : "Available grid power"}
          </span>
        </article>

        <article className={styles.card}>
          <p className={styles.cardLabel}>Grid Voltage</p>
          <strong className={styles.value}>
            {resolvedGridVoltage === null
              ? "—"
              : `${resolvedGridVoltage.toFixed(1)} V`}
          </strong>
          <span
            className={`${styles.hint} ${
              gridOnline === true
                ? styles.online
                : gridOnline === false
                  ? styles.offline
                  : ""
            }`}
          >
            {gridOnline === true
              ? "Grid is present"
              : gridOnline === false
                ? "Grid is absent"
                : "Device did not transmit input voltage"}
          </span>
        </article>

        <article className={styles.card}>
          <p className={styles.cardLabel}>AC output</p>
          <strong className={styles.value}>
            {outputVoltage === null
              ? "—"
              : `${(outputVoltage / 1000).toFixed(1)} V`}
          </strong>
          <span className={styles.hint}>
            This is the output voltage, not a confirmation of grid presence.
          </span>
        </article>
      </section>

      <section className={styles.grid}>
        <article className={styles.panel}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>TELEMETRY</p>
              <h2>Available Data</h2>
            </div>
            {lastUpdate && (
              <span className={styles.updated}>
                Updated {formatLogTime(lastUpdate)}
              </span>
            )}
          </div>

          {telemetryEntries.length === 0 ? (
            <p className={styles.empty}>
              Connect the station to view telemetry data.
            </p>
          ) : (
            <div className={styles.telemetry}>
              {telemetryEntries.map(([name, value]) => (
                <div className={styles.telemetryItem} key={name}>
                  <span>{PARAM_LABELS[name] ?? name}</span>
                  <strong>{formatTelemetryValue(name, value)}</strong>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className={styles.panel}>
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.eyebrow}>DEVICE</p>
              <h2>Station</h2>
            </div>
          </div>
          {deviceInfo ? (
            <dl className={styles.deviceInfo}>
              <div>
                <dt>Model</dt>
                <dd>{deviceInfo.model}</dd>
              </div>
              <div>
                <dt>BLE Name</dt>
                <dd>{deviceInfo.deviceName}</dd>
              </div>
              <div>
                <dt>Serial Number</dt>
                <dd>{deviceInfo.serialNumber}</dd>
              </div>
            </dl>
          ) : (
            <p className={styles.empty}>Information will appear after connection.</p>
          )}

        </article>
      </section>

      {logsOpen && (
        <div
          className={styles.modalOverlay}
          role="presentation"
          onMouseDown={() => setLogsOpen(false)}
        >
          <section
            className={styles.logModal}
            role="dialog"
            aria-modal="true"
            aria-label="Connection Log"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className={styles.modalHeader}>
              <div>
                <p className={styles.eyebrow}>CONNECTION LOG</p>
                <h2>Connection Log</h2>
              </div>
              <div className={styles.modalActions}>
                <button
                  className={styles.copyButton}
                  type="button"
                  onClick={copyLogs}
                  disabled={logs.length === 0}
                >
                  {logsCopied ? "Copied" : "Copy All"}
                </button>
                <button
                  className={styles.copyButton}
                  type="button"
                  onClick={clearLogs}
                  disabled={logs.length === 0}
                >
                  Clear
                </button>
                <button
                  className={styles.closeButton}
                  type="button"
                  onClick={() => setLogsOpen(false)}
                  aria-label="Close logs"
                >
                  ×
                </button>
              </div>
            </header>

            <div
              className={styles.modalLogs}
              ref={logsContainerRef}
              onScroll={handleLogsScroll}
            >
              {logs.map((entry, index) => (
                <div
                  className={styles.logEntry}
                  key={`${entry.timestamp}-${index}`}
                >
                  <span>{formatLogTime(entry.timestamp)}</span>
                  <strong>
                    {entry.message}
                    {entry.data && <code>{entry.data}</code>}
                  </strong>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
