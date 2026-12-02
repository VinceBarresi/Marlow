import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type pg from "pg";
import { quote } from "./pricing.js";
import { discountFor, loadPromo, promoError } from "./promos.js";
import {
  createPaymentIntent,
  createPaymentMethod,
  deletePaymentMethod,
  listPaymentMethods,
  paymentsUnavailableError,
  type PaymentMethod,
} from "./payments-client.js";

type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: "customer" | "staff" | "admin";
};

type Deps = {
  pool: pg.Pool;
  requireUser: (request: FastifyRequest, reply: FastifyReply) => Promise<SessionUser | null>;
};

const ordersUrl = process.env.ORDERS_URL ?? "http://127.0.0.1:4002";

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function cardFromBody(body: Record<string, unknown> | null | undefined) {
  const card = body?.card as Record<string, unknown> | undefined;
  if (!card || typeof card !== "object") return null;
  const number = text(card.number);
  const cvc = text(card.cvc);
  const expMonth = Number(card.expMonth);
  const expYear = Number(card.expYear);
  if (!number || !cvc || !Number.isInteger(expMonth) || !Number.isInteger(expYear)) return null;
  return { number, expMonth, expYear, cvc };
}

async function ordersFetch(user: SessionUser, pathname: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("x-datalab-user", user.id);
  headers.set("x-datalab-role", user.role);
  headers.set("x-datalab-email", user.email);
  if (init.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  return fetch(new URL(pathname, ordersUrl), { ...init, headers });
}

async function cartSubtotal(user: SessionUser) {
  const cartResponse = await ordersFetch(user, "/cart");
  if (!cartResponse.ok) {
    const body = await cartResponse.text();
    throw Object.assign(new Error(body || "Could not read cart."), {
      status: cartResponse.status,
    });
  }
  const cart = (await cartResponse.json()) as {
    items: { lineTotalCents: number }[];
    subtotalCents: number;
  };
  if (!cart.items?.length) {
    throw Object.assign(new Error("Cart is empty."), { status: 400 });
  }
  return cart.subtotalCents;
}

function chargeAmount(subtotalCents: number, fulfillment: string, discountCents: number) {
  const net = Math.max(0, subtotalCents - discountCents);
  const priced = quote(net);
  const shippingCents = fulfillment === "pickup" ? 0 : priced.shippingCents;
  return net + shippingCents + priced.taxCents;
}

export async function registerPaymentsGateway(app: FastifyInstance, { pool, requireUser }: Deps) {
  app.get("/api/payment-methods", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    try {
      const result = await listPaymentMethods(user.id);
      return { paymentMethods: result.data };
    } catch (error) {
      const failure = paymentsUnavailableError(error);
      return reply.code(failure.status).send(failure.body);
    }
  });

  app.post<{
    Body: {
      card?: { number?: string; expMonth?: number; expYear?: number; cvc?: string };
    };
  }>("/api/payment-methods", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    const card = cardFromBody(request.body as Record<string, unknown>);
    if (!card) {
      return reply.code(400).send({ error: "Send card number, expMonth, expYear, and cvc." });
    }
    try {
      const method = await createPaymentMethod({ customer: user.id, card });
      return reply.code(201).send({ paymentMethod: method });
    } catch (error) {
      const failure = paymentsUnavailableError(error);
      return reply.code(failure.status).send(failure.body);
    }
  });

  app.delete<{ Params: { id: string } }>("/api/payment-methods/:id", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;
    try {
      const owned = await listPaymentMethods(user.id);
      if (!owned.data.some((method) => method.id === request.params.id)) {
        return reply.code(404).send({ error: "Payment method not found." });
      }
      const result = await deletePaymentMethod(request.params.id);
      return result;
    } catch (error) {
      const failure = paymentsUnavailableError(error);
      return reply.code(failure.status).send(failure.body);
    }
  });

  app.post<{
    Body: {
      fulfillment?: string;
      locationId?: string;
      shipName?: string;
      shipLine1?: string;
      shipCity?: string;
      shipRegion?: string;
      shipPostalCode?: string;
      shipCountry?: string;
      paymentMethodId?: string;
      saveCard?: boolean;
      giftMessage?: string;
      promoCode?: string;
      addressId?: string;
      card?: { number?: string; expMonth?: number; expYear?: number; cvc?: string };
    };
  }>("/api/checkout", async (request, reply) => {
    const user = await requireUser(request, reply);
    if (!user) return;

    const fulfillment = text(request.body?.fulfillment) || "ship";
    let paymentMethodId = text(request.body?.paymentMethodId);
    const saveCard = Boolean(request.body?.saveCard);
    const card = cardFromBody(request.body as Record<string, unknown>);
    let createdEphemeral: PaymentMethod | null = null;

    try {
      if (!paymentMethodId) {
        if (!card) {
          return reply
            .code(400)
            .send({ error: "Choose a saved card or enter card details to pay." });
        }
        createdEphemeral = await createPaymentMethod({ customer: user.id, card });
        paymentMethodId = createdEphemeral.id;
      }

      const subtotal = await cartSubtotal(user);
      const promoCode = text(request.body?.promoCode).toUpperCase();
      let discountCents = 0;
      if (promoCode) {
        const promo = await loadPromo(pool, promoCode);
        const reason = promoError(promo, subtotal, user.role);
        if (reason) {
          if (createdEphemeral && !saveCard) {
            await deletePaymentMethod(createdEphemeral.id).catch(() => undefined);
          }
          return reply.code(400).send({ error: reason });
        }
        discountCents = discountFor(subtotal, promo!);
      }
      const amount = chargeAmount(subtotal, fulfillment, discountCents);

      let shipName = text(request.body?.shipName);
      let shipLine1 = text(request.body?.shipLine1);
      let shipCity = text(request.body?.shipCity);
      let shipRegion = text(request.body?.shipRegion);
      let shipPostalCode = text(request.body?.shipPostalCode);
      let shipCountry = text(request.body?.shipCountry) || "US";
      const addressId = text(request.body?.addressId);
      if (addressId && fulfillment !== "pickup") {
        const saved = await pool.query<{
          name: string;
          line1: string;
          city: string;
          region: string;
          postal_code: string;
          country: string;
        }>(
          `select name, line1, city, region, postal_code, country
           from addresses where id = $1 and user_id = $2`,
          [addressId, user.id],
        );
        const address = saved.rows[0];
        if (!address) {
          if (createdEphemeral && !saveCard) {
            await deletePaymentMethod(createdEphemeral.id).catch(() => undefined);
          }
          return reply.code(404).send({ error: "Saved address not found." });
        }
        shipName = address.name;
        shipLine1 = address.line1;
        shipCity = address.city;
        shipRegion = address.region;
        shipPostalCode = address.postal_code;
        shipCountry = address.country;
      }

      const intent = await createPaymentIntent({
        amount,
        currency: "usd",
        customer: user.id,
        payment_method: paymentMethodId,
        confirm: true,
      });

      if (intent.status !== "succeeded") {
        if (createdEphemeral && !saveCard) {
          await deletePaymentMethod(createdEphemeral.id).catch(() => undefined);
        }
        return reply.code(402).send({
          error: "Payment was not successful.",
          paymentIntent: intent,
        });
      }

      if (createdEphemeral && !saveCard) {
        await deletePaymentMethod(createdEphemeral.id).catch(() => undefined);
      }

      const checkoutBody = {
        fulfillment,
        locationId: text(request.body?.locationId) || undefined,
        shipName,
        shipLine1,
        shipCity,
        shipRegion,
        shipPostalCode,
        shipCountry,
        giftMessage: text(request.body?.giftMessage) || undefined,
        promoCode: promoCode || undefined,
        paymentIntentId: intent.id,
        paymentLast4: intent.card?.last4 ?? createdEphemeral?.card.last4,
        paymentBrand: intent.card?.brand ?? createdEphemeral?.card.brand,
      };

      const ordersResponse = await ordersFetch(user, "/checkout", {
        method: "POST",
        body: JSON.stringify(checkoutBody),
      });
      const ordersText = await ordersResponse.text();
      return reply
        .code(ordersResponse.status)
        .type(ordersResponse.headers.get("content-type") ?? "application/json")
        .send(ordersText);
    } catch (error) {
      if (createdEphemeral && !saveCard) {
        await deletePaymentMethod(createdEphemeral.id).catch(() => undefined);
      }
      const status =
        typeof (error as { status?: number }).status === "number"
          ? (error as { status: number }).status
          : undefined;
      if (status === 400 || status === 402 || status === 404 || status === 409) {
        const failure = paymentsUnavailableError(error);
        return reply.code(failure.status).send(failure.body);
      }
      if (status && status < 500 && error instanceof Error) {
        return reply.code(status).send({ error: error.message });
      }
      const failure = paymentsUnavailableError(error);
      return reply.code(failure.status).send(failure.body);
    }
  });
}
