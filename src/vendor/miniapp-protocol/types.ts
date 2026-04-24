import { type } from "arktype";

export type LaunchMode = "embed" | "direct";

export const schemaLaunchTokenPayload = type({
  iss: "'digesty.ai'",
  aud: "string",
  sub: "string > 0",
  iat: "number",
  exp: "number",
  jti: "string",
  app_id: "string",
  mode: "'embed' | 'direct'",
  scopes: "string[]",
  "email?": "string",
  "email_verified?": "boolean",
  "name?": "string",
  "picture?": "string",
});

export type LaunchTokenPayload = typeof schemaLaunchTokenPayload.infer;

export const schemaLaunchCodePayload = type({
  iss: "'digesty.ai'",
  aud: "string",
  iat: "number",
  exp: "number",
  jti: "string",
  purpose: "'launch_code'",
  code_challenge: "string",
});

export type LaunchCodePayload = typeof schemaLaunchCodePayload.infer;

export interface AppDeveloper {
  name: string;
  url?: string;
}

export interface AppPublicInfo {
  app_id: string;
  name: string;
  scopes: string[];
  description?: string;
  logo_url?: string;
  developer?: AppDeveloper;
}
