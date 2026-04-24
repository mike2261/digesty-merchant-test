import { type } from "arktype";

export function generateCorrelationID(): string {
  return crypto.randomUUID();
}

const schemaLaunchReady = type({
  type: "'digesty.launch.ready'",
  correlationID: "string",
  appID: "string",
});

const schemaLaunchAck = type({
  type: "'digesty.launch.ack'",
  correlationID: "string",
  appID: "string",
});

const schemaRefreshRequest = type({
  type: "'digesty.launch.refresh-request'",
  correlationID: "string",
});

const schemaRefreshResponse = type({
  type: "'digesty.launch.refresh-response'",
  correlationID: "string",
  token: "string",
  claims: "object",
});

const schemaRefreshError = type({
  type: "'digesty.launch.refresh-error'",
  correlationID: "string",
  code: "string",
  "reason?": "string",
  status: "number",
  message: "string",
});

export function isLaunchMessage(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  if (!("type" in data) || typeof data.type !== "string") return false;
  return data.type.startsWith("digesty.launch.");
}

export function isLaunchReady(data: unknown): data is typeof schemaLaunchReady.infer {
  return schemaLaunchReady.allows(data);
}

export function isLaunchAck(data: unknown): data is typeof schemaLaunchAck.infer {
  return schemaLaunchAck.allows(data);
}

export function isRefreshRequest(data: unknown): data is typeof schemaRefreshRequest.infer {
  return schemaRefreshRequest.allows(data);
}

export function isRefreshResponse(data: unknown): data is typeof schemaRefreshResponse.infer {
  return schemaRefreshResponse.allows(data);
}

export function isRefreshError(data: unknown): data is typeof schemaRefreshError.infer {
  return schemaRefreshError.allows(data);
}
