import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { HandDrawnUnderline } from '../ui/HandDrawn';

interface NavbarProps {
  activePath?: string;
  onSelectPath?: (path: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activePath, onSelectPath }) => {
  const location = useLocation();
  const currentPath = activePath ?? location.pathname;

  const navItems = [
    { name: 'directing', path: '/directing', variant: 0 },
    { name: 'film programming', path: '/film-programming', variant: 1 },
    { name: 'journalism', path: '/journalism', variant: 2 },
    { name: 'producing', path: '/producing', variant: 3 },
  ];

  const handleLinkClick = (e: React.MouseEvent, path: string) => {
    if (onSelectPath) {
      e.preventDefault();
      onSelectPath(path);
    }
  };

  return (
    <header className="w-full pt-7 pb-5 sm:pt-9 sm:pb-6">
      <div className="site-container px-5 sm:px-8 space-y-1.5">
        <div>
          <NavLink
            to="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="text-brand text-ink font-normal lowercase tracking-tight hover:text-earth"
          >
            teodosia dobriyanova
          </NavLink>
        </div>

        <nav aria-label="Primary" className="flex flex-wrap items-center gap-x-5 gap-y-1">
          {navItems.map((item) => {
            const isActive = currentPath === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className={`text-meta lowercase ${
                  isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {isActive ? (
                  <HandDrawnUnderline size="sm" variant={item.variant}>
                    {item.name}
                  </HandDrawnUnderline>
                ) : (
                  item.name
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
