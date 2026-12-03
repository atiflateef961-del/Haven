export function getApiBaseUrl(): string {
  const protocol = process.env.API_PROTOCOL ?? "http";
  if (protocol !== "http" && protocol !== "https") {
    throw new Error("API_PROTOCOL must be http or https.");
  }
  const host = process.env.API_HOST ?? "localhost";
  const authority = host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
  const portValue = process.env.API_PORT ?? "4000";
  const port = Number(portValue);
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error("API_PORT must be an integer between 1 and 65535.");
  }
  const url = new URL(`${protocol}://${authority}`);
  url.port = String(port);
  return url.toString().replace(/\/$/, "");
}
