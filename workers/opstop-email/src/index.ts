/**
 * OPSTOP transactional email Worker — Cloudflare Email Sending binding.
 * Authenticated POST /send from the PHP API (shared secret).
 */

export interface Env {
  EMAIL: {
    send(message: {
      to: string | string[];
      from: string | { email: string; name?: string };
      subject: string;
      html?: string;
      text?: string;
      replyTo?: string | { email: string; name?: string };
    }): Promise<{ messageId: string }>;
  };
  SEND_SECRET: string;
  EMAIL_FROM: string;
  EMAIL_FROM_NAME: string;
}

type SendBody = {
  to?: string;
  subject?: string;
  html?: string;
  text?: string;
  from?: string;
  fromName?: string;
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function unauthorized(): Response {
  return json({ ok: false, error: "unauthorized" }, 401);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let out = 0;
  for (let i = 0; i < a.length; i++) {
    out |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return out === 0;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/health")) {
      return json({ ok: true, service: "opstop-email" });
    }

    if (request.method === "POST" && url.pathname === "/send") {
      const secret = env.SEND_SECRET || "";
      if (!secret) {
        return json({ ok: false, error: "misconfigured" }, 503);
      }
      const auth = request.headers.get("authorization") || "";
      const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
      const alt = (request.headers.get("x-opstop-email-secret") || "").trim();
      const provided = token || alt;
      if (!provided || !timingSafeEqual(provided, secret)) {
        return unauthorized();
      }

      let body: SendBody;
      try {
        body = (await request.json()) as SendBody;
      } catch {
        return json({ ok: false, error: "invalid_json" }, 400);
      }

      const to = String(body.to || "")
        .trim()
        .toLowerCase();
      const subject = String(body.subject || "").trim();
      const html = String(body.html || "").trim();
      const text = String(body.text || "").trim();
      if (!to.includes("@") || !subject || (!html && !text)) {
        return json({ ok: false, error: "invalid_input" }, 400);
      }

      const fromAddress = String(body.from || env.EMAIL_FROM || "noreply@opstop.org").trim();
      const fromName = String(body.fromName || env.EMAIL_FROM_NAME || "OPSTOP").trim();

      try {
        const result = await env.EMAIL.send({
          to,
          from: { email: fromAddress, name: fromName },
          subject,
          html: html || undefined,
          text: text || undefined,
        });
        return json({ ok: true, messageId: result.messageId });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return json({ ok: false, error: "send_failed", detail: message.slice(0, 300) }, 502);
      }
    }

    return json({ ok: false, error: "not_found" }, 404);
  },
} satisfies ExportedHandler<Env>;
