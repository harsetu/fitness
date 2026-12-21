import { NavLink } from 'react-router-dom';

const links = [
  { label: 'Dashboard', to: '/admin' },
  { label: 'Customers', to: '/admin/customers' },
  { label: 'Reports', to: '/admin/reports' },
  { label: 'Videos', to: '/admin/videos' },
  { label: 'Foods', to: '/admin/foods' },
  { label: 'Enquiries', to: '/admin/enquiries' },
  { label: 'Testimonials', to: '/admin/testimonials' },
  { label: 'Before/After', to: '/admin/transformations' },
  { label: 'Settings', to: '/admin/settings' },
];

export default function AdminNav() {
  return (
    <nav className="mt-6 flex w-fit max-w-full flex-wrap gap-1 rounded-3xl bg-card p-1">
      {links.map((l) => (
        <NavLink
          key={l.to}
          to={l.to}
          end={l.to === '/admin'}
          className={({ isActive }) =>
            `rounded-full px-5 py-2 text-sm font-medium transition-colors ${
              isActive ? 'bg-brand text-onbrand' : 'text-muted hover:text-ink'
            }`
          }
        >
          {l.label}
        </NavLink>
      ))}
    </nav>
  );
}
