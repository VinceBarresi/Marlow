import { FormEvent, useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth";
import { api } from "../api";

type SavedCard = {
  id: string;
  card: { brand: string; last4: string; expMonth: number; expYear: number };
};

const defaultExpYear = new Date().getFullYear() + 2;

type Address = {
  id: string;
  name: string;
  line1: string;
  city: string;
  region: string;
  postalCode: string;
  isDefault: boolean;
};

type Notice = {
  id: string;
  title: string;
  body: string;
  sku: string | null;
  readAt: string | null;
};

export function Account() {
  const { user } = useAuth();
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [cardNumber, setCardNumber] = useState("4242424242424242");
  const [expMonth, setExpMonth] = useState("12");
  const [expYear, setExpYear] = useState(String(defaultExpYear));
  const [cvc, setCvc] = useState("123");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [addrName, setAddrName] = useState(user?.name ?? "");
  const [addrLine1, setAddrLine1] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrRegion, setAddrRegion] = useState("");
  const [addrPostal, setAddrPostal] = useState("");
  const [addressError, setAddressError] = useState("");

  const loadCards = useCallback(() => {
    return api<{ paymentMethods: SavedCard[] }>("/api/payment-methods")
      .then((result) => setCards(result.paymentMethods))
      .catch((err: Error) => setError(err.message));
  }, []);

  const loadAddresses = useCallback(() => {
    return api<{ addresses: Address[] }>("/api/addresses")
      .then((result) => setAddresses(result.addresses))
      .catch((err: Error) => setAddressError(err.message));
  }, []);

  const loadNotices = useCallback(() => {
    return api<{ notifications: Notice[] }>("/api/notifications")
      .then((result) => setNotices(result.notifications))
      .catch(() => setNotices([]));
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadCards();
    void loadAddresses();
    void loadNotices();
  }, [user, loadCards, loadAddresses, loadNotices]);

  if (!user) return null;

  async function addCard(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api("/api/payment-methods", {
        method: "POST",
        body: JSON.stringify({
          card: {
            number: cardNumber,
            expMonth: Number(expMonth),
            expYear: Number(expYear),
            cvc,
          },
        }),
      });
      setMessage("Card saved.");
      setCvc("");
      await loadCards();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save card.");
    }
  }

  async function removeCard(id: string) {
    setError("");
    setMessage("");
    try {
      await api(`/api/payment-methods/${encodeURIComponent(id)}`, { method: "DELETE" });
      setMessage("Card removed.");
      await loadCards();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove card.");
    }
  }

  return (
    <>
      <h1 data-testid="account-title">Account</h1>
      <p className="lede" data-testid="account-lede">
        This is the person signed in to Marlow.
      </p>
      <section className="panel stack" style={{ maxWidth: 480 }} data-testid="account-card">
        <div>
          <div className="hint">Name</div>
          <div data-testid="account-name">{user.name}</div>
        </div>
        <div>
          <div className="hint">Email</div>
          <div data-testid="account-email">{user.email}</div>
        </div>
        <div>
          <div className="hint">Role</div>
          <div data-testid="account-role">{user.role}</div>
        </div>
      </section>

      <section
        className="panel stack"
        style={{ maxWidth: 480 }}
        data-testid="account-payment-methods"
      >
        <h2 data-testid="account-cards-title">Saved cards</h2>
        <p className="hint">
          Cards are tokenized by the payments sandbox. Marlow keeps only brand and last four digits.
        </p>
        {cards.length === 0 ? (
          <p data-testid="account-cards-empty">No cards on file.</p>
        ) : (
          <ul className="stack" data-testid="account-cards-list">
            {cards.map((method) => (
              <li key={method.id} className="row" data-testid={`account-card-${method.id}`}>
                <span>
                  {method.card.brand.toUpperCase()} ···· {method.card.last4} (exp{" "}
                  {method.card.expMonth}/{method.card.expYear})
                </span>
                <button
                  type="button"
                  data-testid={`account-card-remove-${method.id}`}
                  onClick={() => void removeCard(method.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className="stack" onSubmit={addCard} data-testid="account-add-card-form">
          <label>
            Card number
            <input
              data-testid="account-card-number"
              inputMode="numeric"
              autoComplete="cc-number"
              value={cardNumber}
              onChange={(event) => setCardNumber(event.target.value)}
            />
          </label>
          <div className="row">
            <label>
              Exp month
              <input
                data-testid="account-card-exp-month"
                inputMode="numeric"
                value={expMonth}
                onChange={(event) => setExpMonth(event.target.value)}
              />
            </label>
            <label>
              Exp year
              <input
                data-testid="account-card-exp-year"
                inputMode="numeric"
                value={expYear}
                onChange={(event) => setExpYear(event.target.value)}
              />
            </label>
            <label>
              CVC
              <input
                data-testid="account-card-cvc"
                inputMode="numeric"
                autoComplete="cc-csc"
                value={cvc}
                onChange={(event) => setCvc(event.target.value)}
              />
            </label>
          </div>
          <button type="submit" data-testid="account-card-save">
            Save card
          </button>
        </form>
        {error ? (
          <p className="error" data-testid="account-cards-error">
            {error}
          </p>
        ) : null}
        {message ? <p data-testid="account-cards-message">{message}</p> : null}
      </section>

      <section className="panel stack" style={{ maxWidth: 480 }} data-testid="account-addresses">
        <h2 data-testid="account-addresses-title">Saved addresses</h2>
        {addresses.length === 0 ? (
          <p data-testid="account-addresses-empty">No saved addresses.</p>
        ) : (
          <ul className="stack" data-testid="account-addresses-list">
            {addresses.map((address) => (
              <li key={address.id} data-testid={`account-address-${address.id}`}>
                <div>
                  {address.name} · {address.line1}, {address.city}, {address.region}{" "}
                  {address.postalCode}
                  {address.isDefault ? " · default" : ""}
                </div>
                <div className="row">
                  {address.isDefault ? null : (
                    <button
                      type="button"
                      data-testid={`account-address-default-${address.id}`}
                      onClick={() => {
                        void api(`/api/addresses/${address.id}/default`, { method: "POST" }).then(
                          () => loadAddresses(),
                        );
                      }}
                    >
                      Make default
                    </button>
                  )}
                  <button
                    type="button"
                    className="quiet"
                    data-testid={`account-address-delete-${address.id}`}
                    onClick={() => {
                      void api(`/api/addresses/${address.id}`, { method: "DELETE" }).then(() =>
                        loadAddresses(),
                      );
                    }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <form
          className="stack"
          data-testid="account-address-form"
          onSubmit={(event) => {
            event.preventDefault();
            setAddressError("");
            void api("/api/addresses", {
              method: "POST",
              body: JSON.stringify({
                name: addrName,
                line1: addrLine1,
                city: addrCity,
                region: addrRegion,
                postalCode: addrPostal,
              }),
            })
              .then(() => {
                setAddrLine1("");
                setAddrCity("");
                setAddrRegion("");
                setAddrPostal("");
                return loadAddresses();
              })
              .catch((err: Error) => setAddressError(err.message));
          }}
        >
          <label>
            Name
            <input
              data-testid="account-address-name"
              value={addrName}
              onChange={(event) => setAddrName(event.target.value)}
            />
          </label>
          <label>
            Street
            <input
              data-testid="account-address-line1"
              value={addrLine1}
              onChange={(event) => setAddrLine1(event.target.value)}
            />
          </label>
          <label>
            City
            <input
              data-testid="account-address-city"
              value={addrCity}
              onChange={(event) => setAddrCity(event.target.value)}
            />
          </label>
          <label>
            State
            <input
              data-testid="account-address-region"
              value={addrRegion}
              onChange={(event) => setAddrRegion(event.target.value)}
            />
          </label>
          <label>
            Postal code
            <input
              data-testid="account-address-postal"
              value={addrPostal}
              onChange={(event) => setAddrPostal(event.target.value)}
            />
          </label>
          <button type="submit" data-testid="account-address-save">
            Save address
          </button>
        </form>
        {addressError ? (
          <p className="error" data-testid="account-address-error">
            {addressError}
          </p>
        ) : null}
      </section>

      <section
        className="panel stack"
        style={{ maxWidth: 480 }}
        data-testid="account-notifications"
      >
        <h2 data-testid="account-notifications-title">Notices</h2>
        {notices.length === 0 ? (
          <p data-testid="account-notifications-empty">No notices.</p>
        ) : (
          <ul className="stack" data-testid="account-notifications-list">
            {notices.map((notice) => (
              <li key={notice.id} data-testid={`account-notice-${notice.id}`}>
                <strong>{notice.title}</strong>
                <div>{notice.body}</div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
