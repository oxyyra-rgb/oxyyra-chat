import "./maintenance.css";
import {
  MaintenanceOverlay,
  MAINTENANCE_MODE,
} from "./maintenance-overlay";

export default function RootTemplate({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <div
        className="maintenance-app-underlay"
        aria-hidden={MAINTENANCE_MODE || undefined}
        inert={MAINTENANCE_MODE || undefined}
      >
        {children}
      </div>
      {MAINTENANCE_MODE ? <MaintenanceOverlay /> : null}
    </>
  );
}
