import { signBody } from "../payments/simintpay";

const TIMEOUT_MS = 15_000;

export type SimintPayPrivacyResult = { ok: true } | { ok: false; error: string };

/**
 * LGPD erasure on the SimIntPay checkout side: wipes the checkout context (IP/UA) of the subject's
 * sales and cancels queued events that were not yet sent to Meta. Calls the platform's integration
 * endpoint (server-to-server), signed like the sales webhook.
 *
 * Requires SIMPAY_API_URL and SIMPAY_INBOUND_TOKEN (the same platform token the track already uses
 * for the pixel endpoint).
 */
export async function callSimintPayPrivacyErase(
	email: string,
	phone: string | null,
): Promise<SimintPayPrivacyResult> {
	const base = process.env.SIMPAY_API_URL?.trim();
	const tag = process.env.SIMPAY_PLATFORM_TAG?.trim();
	const token = process.env.SIMPAY_INBOUND_TOKEN?.trim();
	if (!base || !tag || !token) return { error: "simintpay não configurado", ok: false };
	const body = JSON.stringify({ email, phone: phone ?? null });
	try {
		const res = await fetch(
			new URL(`/platforms/${encodeURIComponent(tag)}/checkout-tracking/erase`, base),
			{
				body,
				headers: {
					"content-type": "application/json",
					"x-access-token": token,
					"x-simintpay-signature": signBody(body, token),
				},
				method: "POST",
				redirect: "error",
				signal: AbortSignal.timeout(TIMEOUT_MS),
			},
		);
		if (!res.ok) return { error: `HTTP ${res.status}`, ok: false };
		return { ok: true };
	} catch (error) {
		const code = (error as { cause?: { code?: unknown } })?.cause?.code;
		return {
			error: typeof code === "string" ? code : error instanceof Error ? error.name : "erro",
			ok: false,
		};
	}
}
