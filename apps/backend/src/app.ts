import express from "express";
import cors from "cors";
import helmet from "helmet";
import { paRouter } from "./routes/pa.router.js";
import { sessionRouter } from "./routes/session.router.js";
import { contactRouter } from "./routes/contact.router.js";
import { healthRouter } from "./routes/health.router.js";
import { globalErrorBoundary } from "./middleware/error-boundary.js";

export const app = express();

// Respect single reverse-proxy hop (Render / Vercel) so req.ip is reliable and unspoofable
app.set("trust proxy", 1);

// Security and Pre-flight Layer
app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-Session-Ticket"],
  })
);

// Payload size clamp (16KB fits 2,000-char contact forms + metadata safely without 413 faults)
app.use(express.json({ limit: "16kb" }));

// Route Assemblies
app.use("/api/v1/pa", paRouter);
app.use("/api/v1/session", sessionRouter);
app.use("/api/v1/contact", contactRouter);
app.use("/healthz", healthRouter);

// Global Error Boundary
app.use(globalErrorBoundary);
