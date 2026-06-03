/**
 * @file Dashboard.jsx
 * @description Role-aware home page with stats, charts, and quick actions.
 *
 * Data sources:
 * - Admin: parallel GET /reports/inventory, inspections, compliance (full analytics)
 * - Inspector/user: aggregate from GET /extinguishers + GET /inspections (client-side countBy)
 *
 * Quick action links use can() for RBAC-aligned CTAs.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { can } from '../utils/permissions';
import { BarChart, PieChart } from '../components/MiniCharts';

/** Build { status: count } map from list items for MiniCharts */
function countBy(items, field) {
  return (items || []).reduce((acc, item) => {
    const key = item[field] || 'unknown';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function DashboardChartPair({ left, right, rightChart = 'bar' }) {
  return (
    <div className="chart-grid">
      <BarChart title={left.title} data={left.data} />
      {rightChart === 'pie' ? (
        <PieChart title={right.title} data={right.data} />
      ) : (
        <BarChart title={right.title} data={right.data} />
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const role = user?.role;
  const [stats, setStats] = useState(null);
  const [charts, setCharts] = useState(null);
  const [userInspections, setUserInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        // Admin dashboard uses report-service aggregates
        if (can(role, 'reports', 'view')) {
          const [inventory, inspections, compliance] = await Promise.all([
            api.getReport('inventory'),
            api.getReport('inspections'),
            api.getReport('compliance'),
          ]);
          setStats({ inventory, inspections, compliance });
          setCharts({
            left: {
              title: 'Extinguishers by status',
              data: inventory?.byStatus || {},
            },
            right: {
              title: 'Inspection workload',
              chart: 'pie',
              data: {
                pending: inspections?.pending ?? 0,
                completed: inspections?.completed ?? 0,
                overdue: inspections?.overdue ?? 0,
              },
            },
          });
        } else {
          // Non-admin: derive charts from raw list endpoints
          const [invRes, inspRes, pendingRes] = await Promise.all([
            api.getExtinguishers({ page: 1, limit: 200 }),
            api.getInspections({ page: 1, limit: 200 }),
            role === 'inspector'
              ? api.getInspections({ page: 1, limit: 1, status: 'pending' })
              : Promise.resolve(null),
          ]);

          const invItems = invRes.items || [];
          const inspItems = inspRes.items || [];
          const byStatus = countBy(invItems, 'status');
          const inspectionsByStatus = countBy(inspItems, 'status');

          if (role === 'user') {
            setStats({ totalExtinguishers: invRes.pagination?.total ?? invItems.length });
            setUserInspections(inspItems.slice(0, 5));
            setCharts({
              left: { title: 'Extinguisher status overview', data: byStatus },
              right: { title: 'Inspection activity', data: inspectionsByStatus },
            });
          } else {
            setStats({
              totalExtinguishers: invRes.pagination?.total ?? invItems.length,
              pendingInspections: pendingRes?.pagination?.total ?? 0,
            });
            setCharts({
              left: { title: 'Extinguisher status', data: byStatus },
              right: { title: 'Inspections by status', data: inspectionsByStatus },
            });
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [role]);

  if (loading) return <div>Loading dashboard...</div>;

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>
          {role === 'admin' && 'Analytics and system overview'}
          {role === 'inspector' && 'Your inspection and maintenance workspace'}
          {role === 'user' && 'Extinguisher status and your inspection history'}
        </p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {can(role, 'reports', 'view') && stats && (
        <>
          <div className="card-grid">
            <div className="stat-card">
              <h3>{stats.inventory?.total ?? 0}</h3>
              <p>Total Extinguishers</p>
            </div>
            <div className="stat-card stat-card-warn">
              <h3>{stats.inspections?.pending ?? 0}</h3>
              <p>Pending Inspections</p>
            </div>
            <div className="stat-card stat-card-danger">
              <h3>{stats.inspections?.overdue ?? 0}</h3>
              <p>Overdue Inspections</p>
            </div>
            <div className="stat-card stat-card-success">
              <h3>{stats.compliance?.complianceRate ?? 0}%</h3>
              <p>Compliance Rate</p>
            </div>
          </div>

          {charts && (
            <DashboardChartPair
              left={charts.left}
              right={charts.right}
              rightChart={charts.right.chart === 'pie' ? 'pie' : 'bar'}
            />
          )}

          {stats.compliance?.expired?.length > 0 && (
            <div className="card">
              <h3 className="section-title-danger">Expired Extinguishers</h3>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Serial</th><th>Location</th><th>Expiry</th></tr>
                  </thead>
                  <tbody>
                    {stats.compliance.expired.slice(0, 5).map((e) => (
                      <tr key={e.id}>
                        <td>{e.serial_number}</td>
                        <td>{e.location}</td>
                        <td>{e.expiry_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {role === 'user' && stats && (
        <>
          <div className="card-grid">
            <div className="stat-card">
              <h3>{stats.totalExtinguishers ?? 0}</h3>
              <p>Extinguishers in system</p>
            </div>
            <div className="stat-card stat-card-warn">
              <h3>{userInspections.length}</h3>
              <p>Recent inspections loaded</p>
            </div>
          </div>
          {charts && <DashboardChartPair left={charts.left} right={charts.right} />}
        </>
      )}

      {role === 'inspector' && stats && (
        <>
          <div className="card-grid">
            <div className="stat-card">
              <h3>{stats.totalExtinguishers ?? 0}</h3>
              <p>Extinguishers (view only)</p>
            </div>
            <div className="stat-card stat-card-warn">
              <h3>{stats.pendingInspections ?? 0}</h3>
              <p>Pending inspections</p>
            </div>
          </div>
          {charts && <DashboardChartPair left={charts.left} right={charts.right} />}
        </>
      )}

      <div className="card">
        <h3 style={{ marginBottom: '1rem' }}>Quick Actions</h3>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Link to="/extinguishers" className="btn btn-primary">View Extinguishers</Link>
          {can(role, 'inspections', 'schedule') && (
            <Link to="/inspections" className="btn btn-secondary">Schedule Inspection</Link>
          )}
          {can(role, 'inspections', 'complete') && (
            <Link to="/inspections" className="btn btn-secondary">Conduct Inspections</Link>
          )}
          {can(role, 'maintenance', 'create') && (
            <Link to="/maintenance" className="btn btn-secondary">Log Maintenance</Link>
          )}
          {can(role, 'reports', 'view') && (
            <Link to="/reports" className="btn btn-secondary">View Reports</Link>
          )}
          {can(role, 'users', 'list') && (
            <Link to="/users" className="btn btn-secondary">Manage Users</Link>
          )}
        </div>
      </div>

      {role === 'user' && userInspections.length > 0 && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Your recent inspections</h3>
          <ul style={{ paddingLeft: '1.25rem', fontSize: '0.9rem' }}>
            {userInspections.map((i) => (
              <li key={i.id}>
                {i.serialNumber} — {i.inspectionDate?.slice?.(0, 10)} ({i.status})
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
