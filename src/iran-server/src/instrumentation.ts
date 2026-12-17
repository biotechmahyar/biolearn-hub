import "dotenv/config";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-proto";
import { NodeSDK } from "@opentelemetry/sdk-node";

// Superlog: when no OTLP settings are given, build them from the ingest key.
const ingestKey = process.env.SUPERLOG_INGEST_KEY;
if (
  !process.env.OTEL_EXPORTER_OTLP_HEADERS &&
  ingestKey?.startsWith("sl_ingest_")
) {
  process.env.OTEL_EXPORTER_OTLP_ENDPOINT ||= "https://superlog.sh/api/ingest";
  process.env.OTEL_EXPORTER_OTLP_HEADERS ||= `x-api-key=${ingestKey}`;
  process.env.OTEL_EXPORTER_OTLP_PROTOCOL ||= "http/protobuf";
}

// With no endpoint and no key, telemetry stays off.
const telemetryOn = Boolean(
  process.env.OTEL_EXPORTER_OTLP_ENDPOINT ||
    process.env.OTEL_EXPORTER_OTLP_HEADERS,
);

if (telemetryOn) {
  const sdk = new NodeSDK({
    serviceName: "nibrc-iran-server",
    traceExporter: new OTLPTraceExporter(),
    instrumentations: [
      getNodeAutoInstrumentations({
        "@opentelemetry/instrumentation-fs": { enabled: false },
      }),
    ],
  });
  sdk.start();

  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => void sdk.shutdown().finally(() => process.exit(0)));
  }
}
