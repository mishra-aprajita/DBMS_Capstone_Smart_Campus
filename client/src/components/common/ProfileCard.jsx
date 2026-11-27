import { Users } from 'lucide-react';
import { StatusBadge } from './StatusBadge';

export function ProfileCard({ user, title = 'My Profile' }) {
  const rowStyle = { display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)' };
  const labelStyle = { color: 'var(--slate-grey)' };
  const Row = ({ label, children }) => (
    <div style={rowStyle}>
      <span style={labelStyle}>{label}:</span>
      {children}
    </div>
  );

  return (
    <div className="card-academic" style={{ maxWidth: '640px' }}>
      <div className="card-header-academic">
        <h3><Users size={18} /> {title}</h3>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '0.88rem' }}>
        <Row label="Full Name"><strong>{user?.full_name || '—'}</strong></Row>
        <Row label="Email"><strong>{user?.email || '—'}</strong></Row>
        <Row label="Department"><strong>{user?.dept_name || '—'}</strong></Row>
        <Row label="Phone"><strong>{user?.phone || '—'}</strong></Row>
        <Row label="User ID"><strong className="num-tabular">#{user?.user_id ?? '—'}</strong></Row>
        <Row label="Role">{user?.role ? <StatusBadge status={user.role} /> : <strong>—</strong>}</Row>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={labelStyle}>Account Standing:</span>
          <StatusBadge status={user?.is_active === 0 ? 'INACTIVE' : 'ACTIVE'} />
        </div>
      </div>
    </div>
  );
}
