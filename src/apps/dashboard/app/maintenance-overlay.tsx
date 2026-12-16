import Image from "next/image";

export const MAINTENANCE_MODE =
  process.env.OXYYRA_MAINTENANCE_MODE?.toLowerCase() !== "off";

export function MaintenanceOverlay() {
  return (
    <section
      className="maintenance-overlay"
      aria-labelledby="maintenance-title"
      aria-describedby="maintenance-description"
      role="status"
    >
      <div className="maintenance-glow maintenance-glow-left" />
      <div className="maintenance-glow maintenance-glow-right" />
      <article className="maintenance-card">
        <header className="maintenance-brand">
          <Image src="/oxyyra-mark.svg" alt="" width={36} height={36} priority />
          <span>Oxyyra Chat</span>
        </header>
        <div className="maintenance-status">
          <i aria-hidden="true" />
          Temporarily unavailable
        </div>
        <h1 id="maintenance-title">We&rsquo;ll be right back.</h1>
        <p id="maintenance-description">
          Oxyyra Chat is currently undergoing essential maintenance. No action
          is required&mdash;please check back shortly.
        </p>
        <footer>
          <span aria-hidden="true" />
          <p>
            <strong>Maintenance in progress</strong>
            The service will return as soon as the work is complete.
          </p>
        </footer>
      </article>
      <small>&copy; {new Date().getUTCFullYear()} Oxyyra</small>
    </section>
  );
}
