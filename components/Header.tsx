import React from 'react';
import Navbar from './Navbar'; // Import Navbar

interface HeaderProps {
  title: string;
}

const Header: React.FC<HeaderProps> = ({ title }) => {
  return (
    <header className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-4 shadow-md sticky top-0 z-50">
      <div className="container mx-auto flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">
          {title}
        </h1>
        <Navbar /> {/* Render Navbar here */}
      </div>
    </header>
  );
};

export default Header;