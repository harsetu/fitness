import { NavLink } from 'react-router-dom';

const tabs = [
  { label: 'Today', to: '/diet' },
  { label: 'History', to: '/diet/history' },
  { label: 'Charts', to: '/diet/charts' },
  { label: 'Progress', to: '/progress' },
  { label: 'Videos', to: '/videos-library' },
  { label: 'Plans', to: '/plans' },
];

export default function DietNav() {
  return (
    <nav className="mb-6 flex w-fit max-w-full overflow-x-auto rounded-full bg-card p-1">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end
          className={({ isActive }) =>
            `shrink-0 rounded-full px-5 py-2 text-sm font-medium transition-colors ${
              isActive ? 'bg-brand text-onbrand' : 'text-muted hover:text-ink'
            }`
          }
        >
          {t.label}
        </NavLink>
      ))}
    </nav>
  );
}
