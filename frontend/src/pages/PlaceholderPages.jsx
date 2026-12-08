export function makeModulePage(title, description) {
  return function ModulePage() {
    return (
      <section className="rounded-xl border border-slate-800 bg-[#0b1430] p-6">
        <h1 className="text-2xl font-bold text-white">{title}</h1>
        <p className="mt-2 text-sm text-slate-300">{description}</p>
      </section>
    );
  };
}

export const InventoryPage = makeModulePage('Inventory & Suppliers', 'Supply digital twin, cold-chain monitoring, and expiry tracking.');
export const OrdersPage = makeModulePage('Orders & Approvals', 'Human-in-the-loop approval queue for high-value relief orders.');
export const FleetPage = makeModulePage('Fleet Telemetry', 'Live vehicle locations, capacity, and simulator controls.');
export const NeedsTriagePage = makeModulePage('Needs & Triage Queue', 'Priority-scored emergency requests and zone coverage.');
export const SimulatorPage = makeModulePage('What-If Crisis Simulator', 'Inject flood rise, bridge closures, and supplier outages.');
export const AuditLogPage = makeModulePage('Tamper-Evident Audit Log', 'SHA-256 hash-chained agent decisions and integrity verification.');
export const EquityPage = makeModulePage('Equity Dashboard', 'Aid fairness metrics across operational zones.');
export const DriverPwaPage = makeModulePage('Driver PWA', 'Assigned deliveries, offline sync queue, and proof of delivery.');
export const SupplierPortalPage = makeModulePage('Supplier Portal', 'Manage depot availability and relief stock.');
