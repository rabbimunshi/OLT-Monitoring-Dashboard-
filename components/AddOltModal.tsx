import React, { useState, useEffect } from 'react';
import { PartialOlt, User, UserRole } from '../types';
import { useAuth } from '../components/AuthContext';
import { getResellers } from '../services/authService';

interface AddOltModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newOlt: PartialOlt) => void;
  isLoading: boolean;
  error: string | null;
}

const AddOltModal: React.FC<AddOltModalProps> = ({ isOpen, onClose, onSave, isLoading, error }) => {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [location, setLocation] = useState('');
  const [selectedResellerId, setSelectedResellerId] = useState<string>(''); // For admin to assign
  const [availableResellers, setAvailableResellers] = useState<User[]>([]);
  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (isOpen && user?.role === UserRole.ADMIN) {
      const resellers = getResellers();
      setAvailableResellers(resellers);
      if (resellers.length > 0) {
        setSelectedResellerId(''); // Option for 'None' or 'Admin'
      }
    }
  }, [isOpen, user]);

  if (!isOpen) return null;

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!name.trim()) errors.name = 'OLT Name is required.';
    if (!ipAddress.trim()) errors.ipAddress = 'IP Address is required.';
    else if (!/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(ipAddress)) errors.ipAddress = 'Invalid IP Address format.';
    if (!location.trim()) errors.location = 'Location is required.';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSave({ 
        name, 
        ipAddress, 
        location, 
        resellerId: user?.role === UserRole.ADMIN && selectedResellerId ? selectedResellerId : undefined 
      });
    }
  };

  const handleClose = () => {
    // Reset form fields and errors when closing
    setName('');
    setIpAddress('');
    setLocation('');
    setSelectedResellerId('');
    setFormErrors({});
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black bg-opacity-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-olt-modal-title"
    >
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-auto p-6 transition-all transform sm:my-8 sm:align-middle">
        <h3 id="add-olt-modal-title" className="text-2xl font-bold text-gray-900 mb-4">
          Add New OLT
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
              OLT Name
            </label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              aria-invalid={formErrors.name ? 'true' : 'false'}
              aria-describedby={formErrors.name ? 'name-error' : undefined}
            />
            {formErrors.name && (
              <p id="name-error" className="mt-1 text-sm text-red-600">
                {formErrors.name}
              </p>
            )}
          </div>
          <div className="mb-4">
            <label htmlFor="ipAddress" className="block text-sm font-medium text-gray-700 mb-1">
              IP Address
            </label>
            <input
              type="text"
              id="ipAddress"
              value={ipAddress}
              onChange={(e) => setIpAddress(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              aria-invalid={formErrors.ipAddress ? 'true' : 'false'}
              aria-describedby={formErrors.ipAddress ? 'ipAddress-error' : undefined}
            />
            {formErrors.ipAddress && (
              <p id="ipAddress-error" className="mt-1 text-sm text-red-600">
                {formErrors.ipAddress}
              </p>
            )}
          </div>
          <div className="mb-6">
            <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
              Location
            </label>
            <input
              type="text"
              id="location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              aria-invalid={formErrors.location ? 'true' : 'false'}
              aria-describedby={formErrors.location ? 'location-error' : undefined}
            />
            {formErrors.location && (
              <p id="location-error" className="mt-1 text-sm text-red-600">
                {formErrors.location}
              </p>
            )}
          </div>

          {user?.role === UserRole.ADMIN && (
            <div className="mb-6">
              <label htmlFor="reseller" className="block text-sm font-medium text-gray-700 mb-1">
                Assign to Reseller (Optional)
              </label>
              <select
                id="reseller"
                value={selectedResellerId}
                onChange={(e) => setSelectedResellerId(e.target.value)}
                className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
              >
                <option value="">-- No Reseller (Admin's OLT) --</option>
                {availableResellers.map((reseller) => (
                  <option key={reseller.id} value={reseller.id}>
                    {reseller.resellerName || reseller.username}
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && (
            <div className="mb-4 text-sm text-red-600 bg-red-50 p-3 rounded-md" role="alert">
              {error}
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isLoading}
            >
              {isLoading ? 'Adding...' : 'Add OLT'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddOltModal;