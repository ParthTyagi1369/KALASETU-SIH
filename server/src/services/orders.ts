/**
 * Order construction and stage progression.
 *
 * The five-stage timeline the tracking page draws is generated here so that both
 * a seeded order and one placed during a demo have exactly the same shape.
 */
import type { Order, OrderStage } from '../domain/types.ts';
import { formatDate, formatStamp } from '../lib/time.ts';

export const STAGES: { stage: OrderStage; label: string; sub: string }[] = [
  { stage: 'placed', label: 'Order placed', sub: 'Payment confirmed, artisan notified' },
  { stage: 'verified', label: 'Verified at hub', sub: 'Authenticity & quality check cleared' },
  { stage: 'packed', label: 'Packed & dispatched', sub: 'Sealed with tamper-proof craft tag' },
  { stage: 'transit', label: 'In transit', sub: 'Moving through the national network' },
  { stage: 'delivered', label: 'Delivered', sub: 'Handed over at the delivery address' },
];

export const stageIndex = (stage: OrderStage) =>
  Math.max(0, STAGES.findIndex((s) => s.stage === stage));

const DAY = 24 * 3600_000;

const fmtDate = formatDate;
const fmtStamp = formatStamp;

/**
 * Build a timeline for an order at `stage`. Completed steps carry a real
 * timestamp working backwards from now; the rest read "Pending", and the final
 * row shows the ETA while the order is still moving.
 */
export const buildTimeline = (
  stage: OrderStage,
  placedAt: Date,
  eta: Date,
): Order['timeline'] => {
  const current = stageIndex(stage);
  return STAGES.map((step, i) => {
    const done = i <= current;
    let at: string;
    if (done) {
      at = fmtStamp(new Date(placedAt.getTime() + i * 2 * DAY));
    } else if (i === STAGES.length - 1) {
      at = `Expected ${fmtDate(eta)}`;
    } else {
      at = 'Pending';
    }
    return { ...step, at, done };
  });
};

export const advanceStage = (stage: OrderStage): OrderStage =>
  STAGES[Math.min(STAGES.length - 1, stageIndex(stage) + 1)].stage;

export interface DraftOrder {
  productId: string;
  artisanId: string;
  userId: string | null;
  qty: number;
  total: number;
  buyer: string;
  buyerCity: string;
  channel: Order['channel'];
  hub: string;
  leadTimeDays: number;
}

/** Everything needed to insert an order row, with dates already formatted. */
export const draftOrderRow = (input: DraftOrder) => {
  const placedAt = new Date();
  const eta = new Date(placedAt.getTime() + input.leadTimeDays * DAY);

  return {
    ...input,
    placedOn: fmtDate(placedAt),
    eta: fmtDate(eta),
    stage: 'placed' as OrderStage,
    courier: 'Awaiting assignment',
    timeline: buildTimeline('placed', placedAt, eta),
    createdAt: placedAt.toISOString(),
  };
};

const COURIERS: Record<string, string> = {
  Retail: 'India Post — Speed Post',
  'Bulk B2B': 'Delhivery Surface Freight',
};

export const courierFor = (channel: Order['channel']) =>
  COURIERS[channel] ?? 'India Post — Speed Post';

/** GST is a flat 12% on handicrafts in this prototype. */
export const GST_RATE = 0.12;

export const priceOrder = (
  product: { price: number; bulkPrice: number; bulkMinQty: number },
  qty: number,
  channel: Order['channel'],
) => {
  const isBulk = channel === 'Bulk B2B' && qty >= product.bulkMinQty;
  const unit = isBulk ? product.bulkPrice : product.price;
  const subtotal = unit * qty;
  const gst = Math.round(subtotal * GST_RATE);
  return {
    unit,
    isBulk,
    subtotal,
    gst,
    saved: isBulk ? (product.price - product.bulkPrice) * qty : 0,
    total: subtotal + gst,
  };
};
