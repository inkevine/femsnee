/**
 * @file ReportPreview.jsx
 * @description Renders report API payloads as summaries, charts, and tables.
 *
 * Used by Reports.jsx; each report type has a dedicated sub-component that maps
 * snake_case API fields to display columns. Falls back to KeyValueGrid for unknown types.
 */

import { BarChart, PieChart, formatLabel } from './MiniCharts';

/** Bulleted summary metrics (label + value pairs) */
function SummaryList({ items }) {
  if (!items?.length) return <p className="report-muted">No items to show.</p>;
  return (
    <ul className="report-summary-list">
      {items.map(({ label, value }) => (
        <li key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </li>
      ))}
    </ul>
  );
}

/** Generic fallback — render arbitrary key/value pairs from unknown report shapes */
function KeyValueGrid({ data }) {
  const entries = Object.entries(data || {}).filter(([, v]) => v !== null && v !== undefined);
  if (!entries.length) return null;
  return (
    <ul className="report-kv-list">
      {entries.map(([key, value]) => (
        <li key={key}>
          <span>{formatLabel(key)}</span>
          <strong>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</strong>
        </li>
      ))}
    </ul>
  );
}

/** Reusable table for report row arrays with configurable column keys */
function SimpleTable({ columns, rows, emptyText = 'No records.' }) {
  if (!rows?.length) return <p className="report-muted">{emptyText}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row.id ?? idx}>
              {columns.map((col) => (
                <td key={col.key}>{row[col.key] ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Inventory report — totals, period activity, status/type bar charts */
function InventoryReport({ data }) {
  const period = data?.periodSummary;
  let periodLine = null;
  if (period?.period === 'daily') periodLine = `${period.addedToday} added today`;
  if (period?.period === 'monthly') periodLine = `${period.addedThisMonth} added this month`;
  if (period?.period === 'yearly') periodLine = `${period.addedThisYear} added this year`;

  return (
    <>
      <section className="report-section">
        <h4>Summary</h4>
        <SummaryList
          items={[
            { label: 'Total extinguishers', value: data?.total ?? 0 },
            ...(periodLine ? [{ label: 'Period activity', value: periodLine }] : []),
          ]}
        />
      </section>
      <div className="chart-grid report-charts">
        <BarChart title="By status" data={data?.byStatus} />
        <BarChart title="By type" data={data?.byType} />
      </div>
    </>
  );
}

/** Inspection workload pie + recent inspections table */
function InspectionsReport({ data }) {
  const workload = {
    pending: data?.pending ?? 0,
    completed: data?.completed ?? 0,
    overdue: data?.overdue ?? 0,
  };

  const recent = (data?.recent || []).map((r) => ({
    id: r.id,
    serial: r.serial_number,
    date: String(r.inspection_date || '').slice(0, 10),
    status: r.status,
    result: r.result || '—',
  }));

  return (
    <>
      <section className="report-section">
        <h4>Summary</h4>
        <SummaryList
          items={[
            { label: 'Pending', value: workload.pending },
            { label: 'Completed', value: workload.completed },
            { label: 'Overdue', value: workload.overdue },
          ]}
        />
      </section>
      <div className="chart-grid report-charts report-charts-single">
        <PieChart title="Inspection workload" data={workload} />
      </div>
      <section className="report-section">
        <h4>Recent inspections</h4>
        <SimpleTable
          columns={[
            { key: 'serial', label: 'Serial' },
            { key: 'date', label: 'Date' },
            { key: 'status', label: 'Status' },
            { key: 'result', label: 'Result' },
          ]}
          rows={recent}
          emptyText="No inspections recorded yet."
        />
      </section>
    </>
  );
}

/** Compliance rate, expired list, upcoming 90-day expirations */
function ComplianceReport({ data }) {
  const expired = (data?.expired || []).map((e) => ({
    id: e.id,
    serial: e.serial_number,
    location: e.location,
    expiry: String(e.expiry_date || '').slice(0, 10),
  }));
  const upcoming = (data?.upcoming || []).map((e) => ({
    id: e.id,
    serial: e.serial_number,
    location: e.location,
    expiry: String(e.expiry_date || '').slice(0, 10),
  }));

  return (
    <>
      <section className="report-section">
        <h4>Summary</h4>
        <SummaryList
          items={[
            { label: 'Compliance rate', value: `${data?.complianceRate ?? 0}%` },
            { label: 'Expired units', value: data?.expiredCount ?? 0 },
            { label: 'Expiring within 90 days', value: data?.upcomingExpirations ?? 0 },
          ]}
        />
      </section>
      <section className="report-section">
        <h4 className="section-title-danger">Expired extinguishers</h4>
        <SimpleTable
          columns={[
            { key: 'serial', label: 'Serial' },
            { key: 'location', label: 'Location' },
            { key: 'expiry', label: 'Expiry date' },
          ]}
          rows={expired}
          emptyText="No expired extinguishers — good standing."
        />
      </section>
      <section className="report-section">
        <h4>Upcoming expirations (90 days)</h4>
        <SimpleTable
          columns={[
            { key: 'serial', label: 'Serial' },
            { key: 'location', label: 'Location' },
            { key: 'expiry', label: 'Expiry date' },
          ]}
          rows={upcoming}
          emptyText="Nothing expiring in the next 90 days."
        />
      </section>
    </>
  );
}

/** Maintenance totals, recent activity, frequency by serial */
function MaintenanceReport({ data }) {
  const recent = (data?.recentActivities || []).map((r) => ({
    id: r.id,
    serial: r.serial_number,
    action: r.action_taken,
    date: String(r.maintenance_date || '').slice(0, 10),
    issues: r.issues_identified || 'None',
  }));
  const frequency = (data?.maintenanceFrequency || []).map((r, idx) => ({
    id: idx,
    serial: r.serial_number,
    count: r.maintenance_count,
  }));

  return (
    <>
      <section className="report-section">
        <h4>Summary</h4>
        <SummaryList
          items={[
            { label: 'Total maintenance records', value: data?.totalMaintenanceRecords ?? 0 },
          ]}
        />
      </section>
      <section className="report-section">
        <h4>Recent maintenance</h4>
        <SimpleTable
          columns={[
            { key: 'serial', label: 'Serial' },
            { key: 'action', label: 'Action taken' },
            { key: 'date', label: 'Date' },
            { key: 'issues', label: 'Issues' },
          ]}
          rows={recent}
          emptyText="No maintenance logged yet."
        />
      </section>
      <section className="report-section">
        <h4>Most serviced units</h4>
        <SimpleTable
          columns={[
            { key: 'serial', label: 'Serial' },
            { key: 'count', label: 'Maintenance count' },
          ]}
          rows={frequency}
          emptyText="No frequency data available."
        />
      </section>
    </>
  );
}

/**
 * Route report type string to the correct layout component.
 * @param {{ type: string, data: object }} props
 */
export default function ReportPreview({ type, data }) {
  if (!data) return <p className="report-muted">No report data loaded.</p>;

  switch (type) {
    case 'inventory':
      return <InventoryReport data={data} />;
    case 'inspections':
      return <InspectionsReport data={data} />;
    case 'compliance':
      return <ComplianceReport data={data} />;
    case 'maintenance':
      return <MaintenanceReport data={data} />;
    default:
      return <KeyValueGrid data={data} />;
  }
}
