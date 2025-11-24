import React from 'react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
}

const Spinner: React.FC<SpinnerProps> = ({ size = 'md' }) => {
  let sizeClasses = 'h-8 w-8';
  if (size === 'sm') {
    sizeClasses = 'h-5 w-5';
  } else if (size === 'lg') {
    sizeClasses = 'h-12 w-12';
  }

  return (
    <div className="flex justify-center items-center py-4">
      <div className={`animate-spin rounded-full ${sizeClasses} border-b-2 border-blue-500`}></div>
    </div>
  );
};

export default Spinner;