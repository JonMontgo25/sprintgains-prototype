import { auth } from "@/lib/auth";

// Neon Auth's own endpoints (session refresh etc.), proxied through our domain.
const handler = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE") =>
  (req: Request, ctx: { params: Promise<{ path: string[] }> }) =>
    (auth().handler()[method] as (r: Request, c: unknown) => Promise<Response>)(req, ctx);

export const GET = handler("GET");
export const POST = handler("POST");
export const PUT = handler("PUT");
export const PATCH = handler("PATCH");
export const DELETE = handler("DELETE");
