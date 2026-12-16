"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import SettingsSelect from "../../settings/settings-select";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Search,
  X,
  Plus, Sparkles, WandSparkles, BriefcaseBusiness, MessagesSquare, ShieldCheck, SlidersHorizontal, Heart,
} from "lucide-react";
import {
  formatSetupPrice,
  findSetupProduct,
  type SetupProduct,
} from "../../../lib/setup-catalog";
import { activateSetup, purchaseSetup } from "./actions";
import styles from "../downloads.module.css";

export default function ShopClient({
  signedIn,
  owned,
  active,
  loadError,
  initialSetup,
  payment,
  receipt,
  products: catalog,
  catalogError = false,
  initialCurrency = "USD",
  expectedUser,
  accountError,
}: {
  products: SetupProduct[];
  catalogError?: boolean;
  initialCurrency?: "USD" | "KES";
  signedIn: boolean;
  owned: string[];
  active: string | null;
  loadError: boolean;
  initialSetup?: string;
  payment?: string;
  receipt?: string;
  expectedUser?: string;
  accountError?: string | null;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [currency, setCurrency] = useState<"USD" | "KES">(initialCurrency);
  const searchInput = useRef<HTMLInputElement>(null);
  const [selected, setSelected] = useState<string | null>(
    findSetupProduct(catalog, initialSetup ?? "")?.id ?? null,
  );
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [busy, startTransition] = useTransition();
  const product = findSetupProduct(catalog, selected ?? "");
  const searchTerm = query.trim().toLowerCase();
  const products = catalog.filter(
    (item) =>
      item.isAvailable!==false && (filter === "all" ||
        (filter === "templates"
          ? item.type === "template"
          : filter === "voices" ? item.type !== "template" : item.type === filter)) &&
      (!searchTerm ||
        [item.name, item.description, ...item.features]
          .join(" ")
          .toLowerCase()
          .includes(searchTerm)),
  );
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (selected && !node.open) node.showModal();
    else if (!selected && node.open) node.close();
  }, [selected]);
  function open(id: string) {
    setSelected(id);
    setConfirm(false);
    setNotice("");
    setError(false);
  }
  const login = (id: string) =>
    `/login?next=${encodeURIComponent(`/download/ai-setups?setup=${id}${expectedUser ? `&android_user=${encodeURIComponent(expectedUser)}` : ""}`)}`;
  function buy(id: string) {
    startTransition(async () => {
      setNotice("");
      setError(false);
      try {
        const result = await purchaseSetup(id, currency,expectedUser);
        if (result.checkoutUrl) {
          window.location.assign(result.checkoutUrl);
          return;
        }
        if (result.owned) {
          router.refresh();
          setNotice(
            "You already own this plugin. You can download it or save it to your profile.",
          );
          return;
        }
        setError(true);
        setNotice(result.error ?? "Checkout could not be started.");
      } catch {
        setError(true);
        setNotice("Checkout could not be reached. Please try again.");
      }
    });
  }
  function save(id: string) {
    startTransition(async () => {
      setNotice("");
      setError(false);
      try {
        const result = await activateSetup(id,expectedUser);
        if (result.success) {
          setConfirm(false);
          setNotice(
            "This plugin is active. Your preferences, writing profile and examples have been saved. Add your confirmed business facts in AI Plugins settings.",
          );
          router.refresh();
        } else {
          setError(true);
          setNotice(result.error ?? "Could not save this plugin.");
        }
      } catch {
        setError(true);
        setNotice("Could not save the plugin. Please try again.");
      }
    });
  }
  function actions(item: SetupProduct, detail = false) {
    if (item.type === "template")
      return (
        <a
          className={styles.secondary}
          href="/ai-setup-template.json"
          download="Oxyyra plugin template.json"
        >
          <Download size={15} />
          Download template
        </a>
      );
    if (!signedIn)
      return (
        <Link className={styles.primary} href={login(item.id)}>
          Sign in to purchase
          <ArrowRight size={15} />
        </Link>
      );
    if (accountError) return <p className={styles.feedbackError} role="alert">{accountError} <Link href="/settings">Switch account</Link></p>;
    if (loadError)
      return (
        <button className={styles.secondary} onClick={() => router.refresh()}>
          Retry access check
        </button>
      );
    if (!owned.includes(item.id))
      return (
        <button
          className={styles.primary}
          disabled={busy}
          onClick={() => (detail ? buy(item.id) : open(item.id))}
        >
          {busy ? "Opening checkout…" : `Continue · ${formatSetupPrice(item, currency)}`}
          <ArrowRight size={15} />
        </button>
      );
    return (
      <>
        <a
          className={styles.secondary}
          href={`/download/ai-setups/${item.id}/file${expectedUser ? `?android_user=${encodeURIComponent(expectedUser)}` : ""}`}
          download
        >
          <Download size={15} />
          Download
        </a>
        <button
          className={styles.primary}
          disabled={busy || active === item.id}
          onClick={() => {
            if (!detail) open(item.id);
            setConfirm(true);
          }}
        >
          {active === item.id ? (
            <>
              <CheckCircle2 size={15} />
              Active
            </>
          ) : (
            "Save to settings"
          )}
        </button>
      </>
    );
  }

  const renderCard = (item: SetupProduct, size: "featured" | "small" | "popular" = "featured") => {
    const featured = ["chat-moderation-of", "blank-template"].includes(item.id);
    const artwork = item.id === "blank-template" ? "/plugin-template-photo.jpg" : "/plugin-moderation-photo.jpg";
    const hash = Array.from(item.id).reduce((value,char) => (value * 31 + char.charCodeAt(0)) >>> 0,0);
    const icons = [Sparkles, WandSparkles, BriefcaseBusiness, MessagesSquare, ShieldCheck, SlidersHorizontal, Heart];
    const Icon = icons[hash % icons.length];
    return <article className={`${styles.setupCard} ${styles.pluginTile} ${featured ? styles.featuredPlugin : styles.iconPlugin}`} key={`${size}-${item.id}`} data-setup-id={item.id} data-card-size={size}>
      <button className={styles.tileButton} onClick={() => open(item.id)} aria-label={`View ${item.name}`}>
        {featured ? <span className={styles.pluginCover} style={{ backgroundImage: `linear-gradient(180deg, transparent, #00180c66), url("${artwork}")` }} aria-hidden="true" /> : <span className={styles.pluginGlyph} data-tint={hash % 4} aria-hidden="true"><Icon size={21}/></span>}
        <span className={styles.tileInfo}>
          <span className={styles.tileName}>{item.name}</span>
          <span className={styles.tileState}>{active === item.id ? "Active" : owned.includes(item.id) ? "Owned" : ""}</span>
        </span>
        <span className={styles.pluginPlus} aria-hidden="true"><Plus size={19}/></span>
      </button>
    </article>;
  };
  const categorySection = (type: "business" | "personality", title: string) => {
    const items = products.filter((item) => item.type === type);
    if (!items.length) return null;
    return <section className={styles.catalogSection} aria-label={title}>
      <header className={styles.categoryHead}><div><h2>{title}</h2></div>
        <button className={styles.viewMore} onClick={() => { setFilter(type); setQuery(""); }}>View more <ArrowRight size={13}/></button>
      </header>
      <div className={styles.categoryRow}>{items.map((item) => renderCard(item, "small"))}</div>
    </section>;
  };

  const message =
    notice ||
    (loadError
      ? "Your purchases could not be loaded. Retry before purchasing or saving."
      : payment === "verified"
        ? "Payment checked. If your purchase appears below, you can now download or activate it."
        : payment === "pending"
          ? "Your payment is still being checked. Refresh after confirmation; no plugin has been activated."
          : payment === "failed"
            ? "Payment was not completed. Nothing has been activated."
            : "");
  return (
    <section className={styles.shopBody}>
      {expectedUser && <p className={accountError ? styles.feedbackError : styles.feedback} role={accountError ? "alert" : "status"}>{accountError ?? "Purchases will be added to the same account you use in Android. Return to the app after payment to refresh your plugins."}</p>}
      {payment === "verified" && receipt && /^OXS-[a-f0-9]{32}$/.test(receipt) && <p><Link href={`/billing/receipts/${encodeURIComponent(receipt)}`}>View your payment receipt</Link></p>}
      {catalogError && <p className={`${styles.feedback} ${styles.feedbackError}`} role="alert">The store could not be loaded. <button className={styles.secondary} onClick={() => router.refresh()}>Retry store</button></p>}
      {message && (
        <p
          className={`${styles.feedback} ${error || loadError ? styles.feedbackError : ""}`}
          role={error || loadError ? "alert" : "status"}
        >
          {message}
        </p>
      )}
      <div className={styles.shopToolbar}>
        <h2 className={styles.toolbarTitle}>AI Plugins</h2>
        <div className="shop-currency">
          <SettingsSelect label="AI Plugins currency" value={currency} onChange={(value) => setCurrency(value as "USD" | "KES")} disabled={busy}>
            <option value="KES">KES</option><option value="USD">USD</option>
          </SettingsSelect>
        </div>
        <div className={styles.filters} aria-label="Plugin categories">
          {[
            ["all", "All plugins"],
            ["voices", "Ready-made"],
            ["business", "Business"],
            ["personality", "Personalities"],
            ["templates", "Templates"],
          ].map(([value, label]) => (
            <button
              key={value}
              className={styles.filter}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={`${styles.shopSearch} setup-shop-search`}>
          <Search size={16} aria-hidden="true" />
          <label className={styles.visuallyHidden} htmlFor="setup-search">
            Search AI Plugins
          </label>
          <input
            ref={searchInput}
            id="setup-search"
            type="search"
            placeholder="Search plugins…"
            value={query}
            maxLength={120}
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                searchInput.current?.focus();
              }}
            >
              <X size={15} />
            </button>
          )}
        </div>
        <span
          className={styles.shopCount}
          aria-live="polite"
          aria-atomic="true"
        >
          {products.length} {products.length === 1 ? "plugin" : "plugins"}
        </span>
      </div>
      {!catalogError && products.length === 0 && (
        <div className={styles.emptyResults} role="status">
          <Search size={24} aria-hidden="true" />
          <h2>No plugins found</h2>
          <p>Try different keywords, or reset your search and filters.</p>
          <button
            className={styles.secondary}
            onClick={() => {
              setQuery("");
              setFilter("all");
              searchInput.current?.focus();
            }}
          >
            Reset search & filters
          </button>
        </div>
      )}

      {(filter !== "all" || searchTerm) ? (
        <div className={styles.resultsGrid}>{products.map((item) => renderCard(item, "small"))}</div>
      ) : (
        <>
          <header className={styles.categoryHead}><h2>Featured</h2></header>
          <div className={styles.shopGrid} aria-label="Featured plugins">
            {["chat-moderation-of", "blank-template"].map((id) => findSetupProduct(products, id)).filter((item): item is SetupProduct => Boolean(item)).map((item) => renderCard(item))}
          </div>
          {categorySection("business", "Business")}
          {categorySection("personality", "Personalities")}
          {catalog.some(item=>item.isAvailable===false&&owned.includes(item.id))&&<section className={styles.catalogSection} aria-label="Your purchased plugins"><div className={styles.popularRow}>{catalog.filter(item=>item.isAvailable===false&&owned.includes(item.id)).map(item=>renderCard(item,"popular"))}</div></section>}
          {products.some((item) => item.price > 0) && <section className={styles.catalogSection} aria-label="Popular purchases">
            <header className={styles.categoryHead}><div><h2>Popular purchases</h2></div></header>
            <div className={styles.popularRow}>{products.filter((item) => item.price > 0 && !["chat-moderation-of","blank-template"].includes(item.id)).sort((a, b) => b.purchaseCount - a.purchaseCount || a.name.localeCompare(b.name)).slice(0, 4).map((item) => renderCard(item, "popular"))}</div>
          </section>}
        </>
      )}
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="setup-detail-title"
        onCancel={() => setSelected(null)}
        onClose={() => {
          setSelected(null);
          setConfirm(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const box = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < box.left ||
              event.clientX > box.right ||
              event.clientY < box.top ||
              event.clientY > box.bottom
            )
              setSelected(null);
          }
        }}
      >
        {product && (
          <>
            <div className={styles.dialogHead}>
              <span className={styles.eyebrow}>
                {product.type === "template"
                  ? "YOUR STARTING POINT"
                  : "READY-MADE VOICE"}
              </span>
              <button
                className={styles.close}
                aria-label="Close plugin details"
                onClick={() => setSelected(null)}
              >
                <X size={17} />
              </button>
            </div>
            <div className={styles.dialogBody}>
              <h2 id="setup-detail-title">{product.name}</h2>
              <p>{product.description}</p>
              <span className={styles.price}>
                {product.price ? `${formatSetupPrice(product, currency)} · one-time` : "Free template"}
              </span>
              {product.promotionName && <p>{product.promotionName} · discounted from {currency === "KES" ? `KSh ${product.originalPrice}` : `≈$${((product.originalPrice ?? product.price) / 130).toFixed(2)}`}</p>}
              <ul className={styles.features}>
                {product.features.map((feature) => (
                  <li key={feature}>
                    <Check size={14} />
                    {feature}
                  </li>
                ))}
              </ul>
              {product.type !== "template" && (
                <div className={styles.preview}>
                  <span>REPLY STYLE PREVIEW</span>“{product.preview.reply}”
                </div>
              )}
              {notice && (
                <p
                  className={`${styles.feedback} ${error ? styles.feedbackError : ""}`}
                  role={error ? "alert" : "status"}
                >
                  {notice}
                </p>
              )}
              {confirm && owned.includes(product.id) && (
                <div className={styles.confirm}>
                  This replaces your saved voice and reply preferences. Existing
                  examples stay, and new examples are added without duplicates.
                  Your subscription does not change.
                  <div
                    className={styles.setupActions}
                    style={{ marginTop: 12 }}
                  >
                    <button
                      className={styles.primary}
                      disabled={busy}
                      onClick={() => save(product.id)}
                    >
                      {busy ? "Saving…" : "Confirm & activate"}
                    </button>
                    <button
                      className={styles.secondary}
                      disabled={busy}
                      onClick={() => setConfirm(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {!confirm && (
                <div className={styles.setupActions}>
                  {actions(product, true)}
                </div>
              )}
              <div className={styles.dialogFoot}>
                {product.type === "template"
                  ? "A blank template does not overwrite your settings. Fill it, then upload and review it in AI Plugins."
                  : "Add your confirmed business facts after activation. A plugin purchase does not include an AI subscription or unlock paid reply lengths."}{" "}
                <Link href="/settings">Open AI Plugins settings ↗</Link>
              </div>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
