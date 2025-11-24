import React from 'react';
import { useAuth } from './AuthContext';
import { UserRole } from '../types';
import Spinner from './Spinner';

const Navbar: React.FC = () => {
  const { user, logout, isLoadingAuth } = useAuth();

  if (!user) {
    return null; // Don't show navbar if not logged in
  }

  const handleLogout = async () => {
    await logout();
  };

  return (
    <nav className="flex items-center space-x-4">
      <span className="text-white text-sm">
        Logged in as{' '}
        <span className="font-semibold">
          {user.role === UserRole.ADMIN ? 'Admin' : (user.resellerName || user.username)}
        </span>
      </span>

      {/* Add role-based navigation links here if needed */}
      {/* Example:
      {user.role === UserRole.ADMIN && (
        <a href="/admin" className="text-white hover:text-blue-200">Admin Dashboard</a>
      )}
      {user.role === UserRole.RESELLER && (
        <a href="/reseller" className="text-white hover:text-blue-200">My OLTs</a>
      )}
      */}

      <button
        onClick={handleLogout}
        className="flex items-center px-3 py-1 bg-blue-700 text-white rounded-md hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={isLoadingAuth}
        aria-label={isLoadingAuth ? "Logging out..." : "Logout"}
      >
        {isLoadingAuth ? (
          <Spinner size="sm" />
        ) : (
          <>
            <svg
              className="h-4 w-4 mr-1"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H5a3 3 0 01-3-3V7a3 3 0 013-3h5a3 3 0 013 3v1"
              />
            </svg>
            Logout
          </>
        )}
      </button>
    </nav>
  );
};

export default Navbar;