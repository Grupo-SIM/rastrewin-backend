import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

/** Valores do filtro "Afiliado" que não são um código (os mesmos do track; "~" não existe em código de afiliado). */
export const ANY_AFFILIATE = "~todos";
export const NO_AFFILIATE = "~sem";

const DAY_MS = 86_400_000;

/** Meia-noite de Brasília do dia "YYYY-MM-DD" (UTC-3 fixo: o Brasil não tem horário de verão desde 2019). */
function startOfDay(ymd: string): Date {
	const at = /^\d{4}-\d{2}-\d{2}$/.test(ymd) ? new Date(`${ymd}T00:00:00Z`) : null;
	// o toISOString recusa dia que não existe (31/02 viraria 03/03)
	if (!at || Number.isNaN(at.getTime()) || at.toISOString().slice(0, 10) !== ymd)
		throw new BadRequestException("Data inválida.");
	return new Date(`${ymd}T00:00:00-03:00`);
}

/**
 * Filtro de data da lista de clientes: dias de Brasília, inclusivos, pela data mostrada na linha ("Pago em"
 * para quem pagou, "Cadastrado em" para quem não pagou), a mesma de `recentFirst`. Vazio = sem limite.
 */
export function dateWhere(from: string, to: string): Prisma.UserWhereInput | undefined {
	if (!from && !to) return undefined;
	const range: Prisma.DateTimeFilter = {
		...(from ? { gte: startOfDay(from) } : {}),
		...(to ? { lt: new Date(startOfDay(to).getTime() + DAY_MS) } : {}),
	};
	return { OR: [{ paidAt: range }, { createdAt: range, paidAt: null }] };
}

/** Filtro de afiliado do cadastro (`tracking.aff`): `~todos`, `~sem` ou um código. Vazio = todos os clientes. */
export function affiliateWhere(affiliate: string): Prisma.UserWhereInput | undefined {
	if (!affiliate) return undefined;
	if (affiliate === ANY_AFFILIATE) return { tracking: { path: ["aff"], string_starts_with: "" } };
	// DbNull com path: vale para quem não tem a chave e para quem não tem rastreamento nenhum
	if (affiliate === NO_AFFILIATE) return { tracking: { equals: Prisma.DbNull, path: ["aff"] } };
	return { tracking: { equals: affiliate, path: ["aff"] } };
}

/** Código do afiliado guardado no cadastro (já validado por `sanitizeTracking` ao gravar). */
export function affiliateOf(tracking: Prisma.JsonValue): string | null {
	if (!tracking || typeof tracking !== "object" || Array.isArray(tracking)) return null;
	return typeof tracking.aff === "string" ? tracking.aff : null;
}

/** Clientes por código, do que tem mais para o que tem menos. */
export function countAffiliates(rows: { tracking: Prisma.JsonValue }[]): { code: string; count: number }[] {
	const counts = new Map<string, number>();
	for (const r of rows) {
		const code = affiliateOf(r.tracking);
		if (code) counts.set(code, (counts.get(code) ?? 0) + 1);
	}
	return [...counts]
		.map(([code, count]) => ({ code, count }))
		.sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
}
