import { useState, useEffect, useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { DataTable } from './DataTable';
import { StatusBadge } from './StatusBadge';
import { api } from '../../services/api';

const rows = (v) => (Array.isArray(v) ? v : []);
const withValue = (v) => rows(v).map((d) => ({ ...d, value: Number(d.value) || 0 }));
const tipStyle = { backgroundColor: 'var(--card-bg)', color: 'var(--text-primary)', borderRadius: '8px', border: '1px solid var(--card-border)' };

function Card({ title, children }) {
  return (
    <div className="card-academic">
      <div className="card-header-academic"><h3>{title}</h3></div>
      {children}
    </div>
  );
}

function VBar({ data, x, y, color }) {
  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
          <XAxis dataKey={x} stroke="var(--text-muted)" fontSize={12} />
          <YAxis allowDecimals={false} stroke="var(--text-muted)" fontSize={12} />
          <Tooltip contentStyle={tipStyle} />
          <Bar dataKey={y} fill={color} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function HBar({ data, color }) {
  return (
    <div style={{ width: '100%', height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" stroke="var(--card-border)" />
          <XAxis type="number" allowDecimals={false} stroke="var(--text-muted)" fontSize={12} />
          <YAxis type="category" dataKey="name" width={140} stroke="var(--text-muted)" fontSize={11} />
          <Tooltip contentStyle={tipStyle} />
          <Bar dataKey="value" fill={color} radius={[0, 4, 4, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Shared analytics view. `sections` picks which cards to show:
 * monthly, top, status, dept, util, unused, peak, expenditure
 */
export function ReportsPanel({ sections = [] }) {
  const [analytics, setAnalytics] = useState({});
  const [maintenance, setMaintenance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api('/analytics').catch(() => ({})),
      sections.includes('expenditure') ? api('/maintenance').catch(() => []) : Promise.resolve([])
    ]).then(([a, m]) => {
      if (!active) return;
      setAnalytics(a || {});
      setMaintenance(rows(m));
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const spend = useMemo(() => {
    const map = {};
    maintenance.filter((m) => m.cost != null && m.cost !== '').forEach((m) => {
      const k = m.resource_code;
      if (!map[k]) map[k] = { resource_code: m.resource_code, resource_name: m.resource_name, tickets: 0, total: 0 };
      map[k].tickets += 1;
      map[k].total += Number(m.cost) || 0;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [maintenance]);
  const grandTotal = spend.reduce((sum, r) => sum + r.total, 0);

  const cards = {
    monthly: (
      <Card key="monthly" title="Bookings per Month">
        <VBar data={rows(analytics.monthly)} x="month" y="bookings" color="#B69A65" />
      </Card>
    ),
    top: (
      <Card key="top" title="Most Booked Facilities">
        <HBar data={withValue(analytics.top)} color="#17283D" />
      </Card>
    ),
    status: (
      <Card key="status" title="Bookings by Status">
        <DataTable
          pageSize={6}
          isLoading={loading}
          columns={[
            { key: 'name', label: 'Status', render: (r) => <StatusBadge status={r.name} /> },
            { key: 'value', label: 'Bookings', render: (r) => <span className="num-tabular">{r.value}</span> }
          ]}
          data={rows(analytics.status)}
        />
      </Card>
    ),
    dept: (
      <Card key="dept" title="Bookings by Department">
        <VBar data={withValue(analytics.byDept)} x="name" y="value" color="#23533E" />
      </Card>
    ),
    util: (
      <Card key="util" title="Facility Usage Hours">
        <DataTable
          pageSize={8}
          isLoading={loading}
          columns={[
            { key: 'resource_code', label: 'Code', render: (r) => <strong className="num-tabular">{r.resource_code}</strong> },
            { key: 'resource_name', label: 'Facility', render: (r) => <strong>{r.resource_name}</strong> },
            { key: 'hours', label: 'Hours Used', render: (r) => <span className="num-tabular">{r.hours} hrs</span> }
          ]}
          data={rows(analytics.util)}
        />
      </Card>
    ),
    unused: (
      <Card key="unused" title="Never Booked Facilities">
        <DataTable
          pageSize={6}
          isLoading={loading}
          emptyMessage="Every facility has been booked at least once."
          columns={[
            { key: 'resource_code', label: 'Code', render: (r) => <strong className="num-tabular">{r.resource_code}</strong> },
            { key: 'resource_name', label: 'Facility', render: (r) => <strong>{r.resource_name}</strong> }
          ]}
          data={rows(analytics.unused)}
        />
      </Card>
    ),
    peak: (
      <Card key="peak" title="Busiest Hours of the Day">
        <VBar data={rows(analytics.peak).map((d) => ({ hour: `${d.hour}:00`, value: Number(d.value) || 0 }))} x="hour" y="value" color="#8C2A28" />
      </Card>
    ),
    expenditure: (
      <Card key="expenditure" title={`Maintenance Expenditure (Total: $${grandTotal.toFixed(2)})`}>
        <DataTable
          pageSize={8}
          isLoading={loading}
          emptyMessage="No repair costs recorded yet."
          columns={[
            { key: 'resource_code', label: 'Code', render: (r) => <strong className="num-tabular">{r.resource_code}</strong> },
            { key: 'resource_name', label: 'Facility', render: (r) => <strong>{r.resource_name}</strong> },
            { key: 'tickets', label: 'Repairs', render: (r) => <span className="num-tabular">{r.tickets}</span> },
            { key: 'total', label: 'Total Cost', render: (r) => <span className="num-tabular">${r.total.toFixed(2)}</span> }
          ]}
          data={spend}
        />
      </Card>
    )
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
      {sections.map((s) => cards[s])}
    </div>
  );
}
