import "server-only";
import { ORDER_EXPIRY_DAYS, VOUCHER_PRICE_CZK } from "@/config/poukaz";
import { publicToken, variableSymbol, voucherCode } from "./codes";
import type { OrderInput } from "./validate";

export type OrderRow = {
  id: number;
  public_token: string;
  vs: string;
  buyer_name: string;
  buyer_email: string;
  quantity: number;
  amount_czk: number;
  /** Zastaralé – věnování je od migrace 0002 u každého poukazu (vouchers.dedication). */
  dedication: string;
  status: "pending" | "paid";
  consent_at: string;
  created_at: string;
  paid_at: string | null;
  vouchers_sent_at: string | null;
  send_count: number;
  last_send_error: string | null;
};

export type VoucherRow = {
  id: number;
  order_id: number;
  code: string;
  recipient_name: string;
  dedication: string;
  position: number;
  used_at: string | null;
};

export type OrderWithVouchers = OrderRow & { vouchers: VoucherRow[] };
export type OrderState = "pending" | "paid" | "expired";

export function expiryCutoff(now: Date = new Date()): string {
  return new Date(now.getTime() - ORDER_EXPIRY_DAYS * 24 * 3600_000).toISOString();
}

/** Propadlá = nezaplacená a starší než ORDER_EXPIRY_DAYS. Počítá se při čtení, nic se samo nemaže. */
export function orderState(o: Pick<OrderRow, "status" | "created_at">, now: Date = new Date()): OrderState {
  if (o.status === "paid") return "paid";
  return o.created_at < expiryCutoff(now) ? "expired" : "pending";
}

export function expiresAt(o: Pick<OrderRow, "created_at">): Date {
  return new Date(new Date(o.created_at).getTime() + ORDER_EXPIRY_DAYS * 24 * 3600_000);
}

function isUniqueViolation(err: unknown): boolean {
  return err instanceof Error && /UNIQUE constraint failed/i.test(err.message);
}

/** Uloží objednávku a poukazy v jedné transakci. Při (vzácné) kolizi VS nebo kódu zkusí nové. */
export async function createOrder(db: D1Database, input: OrderInput): Promise<OrderWithVouchers> {
  const now = new Date().toISOString();
  for (let attempt = 0; attempt < 6; attempt++) {
    const vs = variableSymbol();
    const token = publicToken();
    const codes = new Set<string>();
    while (codes.size < input.recipients.length) codes.add(voucherCode());
    const codeList = [...codes];
    const amount = input.recipients.length * VOUCHER_PRICE_CZK;

    const stmts = [
      db
        .prepare(
          `INSERT INTO orders (public_token, vs, buyer_name, buyer_email, quantity, amount_czk, dedication, consent_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(token, vs, input.buyerName, input.buyerEmail, input.recipients.length, amount, "", now, now),
      ...input.recipients.map((r, i) =>
        db
          .prepare(
            `INSERT INTO vouchers (order_id, code, recipient_name, dedication, position)
             VALUES ((SELECT id FROM orders WHERE vs = ?), ?, ?, ?, ?)`,
          )
          .bind(vs, codeList[i], r.name, r.dedication, i + 1),
      ),
    ];
    try {
      await db.batch(stmts);
    } catch (err) {
      if (isUniqueViolation(err)) continue;
      throw err;
    }
    const order = await getOrderByToken(db, token);
    if (!order) throw new Error("Objednávka se po uložení nenašla.");
    return order;
  }
  throw new Error("Nepodařilo se vygenerovat unikátní variabilní symbol.");
}

async function attachVouchers(db: D1Database, orders: OrderRow[]): Promise<OrderWithVouchers[]> {
  if (orders.length === 0) return [];
  const ids = orders.map((o) => o.id);
  // D1 má limit 100 parametrů na dotaz → po dávkách
  const vouchers: VoucherRow[] = [];
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const { results } = await db
      .prepare(`SELECT * FROM vouchers WHERE order_id IN (${part.map(() => "?").join(",")}) ORDER BY position`)
      .bind(...part)
      .all<VoucherRow>();
    vouchers.push(...results);
  }
  return orders.map((o) => ({ ...o, vouchers: vouchers.filter((v) => v.order_id === o.id) }));
}

export async function getOrderByToken(db: D1Database, token: string): Promise<OrderWithVouchers | null> {
  const o = await db.prepare("SELECT * FROM orders WHERE public_token = ?").bind(token).first<OrderRow>();
  return o ? (await attachVouchers(db, [o]))[0] : null;
}

export async function getOrderById(db: D1Database, id: number): Promise<OrderWithVouchers | null> {
  const o = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first<OrderRow>();
  return o ? (await attachVouchers(db, [o]))[0] : null;
}

export async function listOrders(db: D1Database, state: OrderState, search?: string): Promise<OrderWithVouchers[]> {
  const cutoff = expiryCutoff();
  let where =
    state === "paid"
      ? "status = 'paid'"
      : state === "pending"
        ? "status = 'pending' AND created_at >= ?1"
        : "status = 'pending' AND created_at < ?1";
  const binds: unknown[] = state === "paid" ? [] : [cutoff];
  if (search) {
    const idx = binds.length + 1;
    where += ` AND (vs LIKE ?${idx} OR buyer_name LIKE ?${idx} OR buyer_email LIKE ?${idx}
      OR id IN (SELECT order_id FROM vouchers WHERE recipient_name LIKE ?${idx} OR code LIKE ?${idx}))`;
    binds.push(`%${search}%`);
  }
  const order = state === "paid" ? "paid_at DESC" : "created_at DESC";
  const { results } = await db
    .prepare(`SELECT * FROM orders WHERE ${where} ORDER BY ${order} LIMIT 500`)
    .bind(...binds)
    .all<OrderRow>();
  return attachVouchers(db, results);
}

export async function stateCounts(db: D1Database): Promise<Record<OrderState, number> & { soldVouchers: number; revenue: number; usedVouchers: number }> {
  const cutoff = expiryCutoff();
  const row = await db
    .prepare(
      `SELECT
         SUM(status = 'pending' AND created_at >= ?1) AS pending,
         SUM(status = 'paid') AS paid,
         SUM(status = 'pending' AND created_at < ?1) AS expired,
         COALESCE(SUM(CASE WHEN status = 'paid' THEN quantity END), 0) AS soldVouchers,
         COALESCE(SUM(CASE WHEN status = 'paid' THEN amount_czk END), 0) AS revenue,
         (SELECT COUNT(*) FROM vouchers v JOIN orders o ON o.id = v.order_id WHERE v.used_at IS NOT NULL AND o.status = 'paid') AS usedVouchers
       FROM orders`,
    )
    .bind(cutoff)
    .first<Record<string, number | null>>();
  return {
    pending: row?.pending ?? 0,
    paid: row?.paid ?? 0,
    expired: row?.expired ?? 0,
    soldVouchers: row?.soldVouchers ?? 0,
    revenue: row?.revenue ?? 0,
    usedVouchers: row?.usedVouchers ?? 0,
  };
}

export async function markPaid(db: D1Database, id: number): Promise<void> {
  await db
    .prepare("UPDATE orders SET status = 'paid', paid_at = COALESCE(paid_at, ?) WHERE id = ?")
    .bind(new Date().toISOString(), id)
    .run();
}

export async function markSent(db: D1Database, id: number): Promise<void> {
  await db
    .prepare("UPDATE orders SET vouchers_sent_at = ?, send_count = send_count + 1, last_send_error = NULL WHERE id = ?")
    .bind(new Date().toISOString(), id)
    .run();
}

export async function markSendError(db: D1Database, id: number, error: string): Promise<void> {
  await db.prepare("UPDATE orders SET last_send_error = ? WHERE id = ?").bind(error.slice(0, 500), id).run();
}

export async function deleteOrder(db: D1Database, id: number): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM vouchers WHERE order_id = ?").bind(id),
    db.prepare("DELETE FROM orders WHERE id = ?").bind(id),
  ]);
}

export async function deleteExpired(db: D1Database): Promise<number> {
  const cutoff = expiryCutoff();
  const sub = "SELECT id FROM orders WHERE status = 'pending' AND created_at < ?";
  const [, res] = await db.batch([
    db.prepare(`DELETE FROM vouchers WHERE order_id IN (${sub})`).bind(cutoff),
    db.prepare("DELETE FROM orders WHERE status = 'pending' AND created_at < ?").bind(cutoff),
  ]);
  return res.meta.changes ?? 0;
}

export type VoucherWithOrder = VoucherRow & {
  status: OrderRow["status"];
  created_at: string;
  paid_at: string | null;
  vs: string;
  buyer_name: string;
};

export async function getVoucherByCode(db: D1Database, code: string): Promise<VoucherWithOrder | null> {
  return db
    .prepare(
      `SELECT v.*, o.status, o.created_at, o.paid_at, o.vs, o.buyer_name
       FROM vouchers v JOIN orders o ON o.id = v.order_id WHERE v.code = ?`,
    )
    .bind(code)
    .first<VoucherWithOrder>();
}

export type UsedVoucher = VoucherRow & { vs: string; buyer_name: string; buyer_email: string; quantity: number };

/** Uplatněné (u vstupu naskenované) poukazy zaplacených objednávek, nejnovější nahoře. */
export async function listUsedVouchers(db: D1Database, search?: string): Promise<UsedVoucher[]> {
  let where = "v.used_at IS NOT NULL AND o.status = 'paid'";
  const binds: unknown[] = [];
  if (search) {
    where += " AND (o.vs LIKE ?1 OR o.buyer_name LIKE ?1 OR o.buyer_email LIKE ?1 OR v.recipient_name LIKE ?1 OR v.code LIKE ?1)";
    binds.push(`%${search}%`);
  }
  const { results } = await db
    .prepare(
      `SELECT v.*, o.vs, o.buyer_name, o.buyer_email, o.quantity
       FROM vouchers v JOIN orders o ON o.id = v.order_id
       WHERE ${where} ORDER BY v.used_at DESC LIMIT 500`,
    )
    .bind(...binds)
    .all<UsedVoucher>();
  return results;
}

/** Atomicky: povede se jen jednou, a jen u zaplaceného poukazu. */
export async function markVoucherUsed(db: D1Database, code: string): Promise<boolean> {
  const res = await db
    .prepare(
      `UPDATE vouchers SET used_at = ?
       WHERE code = ? AND used_at IS NULL
         AND order_id IN (SELECT id FROM orders WHERE status = 'paid')`,
    )
    .bind(new Date().toISOString(), code)
    .run();
  return (res.meta.changes ?? 0) > 0;
}

export async function markVoucherUnused(db: D1Database, code: string): Promise<void> {
  await db.prepare("UPDATE vouchers SET used_at = NULL WHERE code = ?").bind(code).run();
}
