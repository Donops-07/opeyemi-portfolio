import { app } from "./app.js";

const PORT = process.env.PORT || 4000;

const server = app.listen(PORT, () => {
  console.log(`[ZeroTrustBackend] API Gateway online on port ${PORT}`);
  console.log(`[ZeroTrustBackend] Environment: ${process.env.NODE_ENV || "development"}`);
});

// Graceful Process Lifecycle for Render Deployments
function handleGracefulShutdown(signal: string) {
  console.log(`[ZeroTrustBackend] Received ${signal}. Initiating graceful shutdown...`);
  server.close(() => {
    console.log("[ZeroTrustBackend] HTTP server closed cleanly. Process exiting.");
    process.exit(0);
  });

  // Force shutdown after 10s if connections linger
  setTimeout(() => {
    console.error("[ZeroTrustBackend] Forcing shutdown after timeout.");
    process.exit(1);
  }, 10000);
}

process.on("SIGTERM", () => handleGracefulShutdown("SIGTERM"));
process.on("SIGINT", () => handleGracefulShutdown("SIGINT"));
