import React, { useState, useEffect, useCallback } from 'react';
import { User, OLT, UserRole } from '../types';
import { getMockResellers, getOltData, assignOltToReseller } from '../services/oltService';
import Spinner from './Spinner';
import { useAuth } from './AuthContext';

interface AssignOltFormProps {
  resellers: User[];
  olts: OLT[];
  onAssignmentComplete: () => void;
}

const AssignOltForm: React.FC<AssignOltFormProps> = ({ resellers, olts, onAssignmentComplete }) => {
  const [selectedOlt, setSelectedOlt] = useState<string>('');
  const [selectedReseller, setSelectedReseller] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOlt || !selectedReseller) {
      setError('Please select both an OLT and a Reseller.');
      return;
    }
    setError(null);
    setSuccess(null);
    setIsLoading(true);
    try {
      await assignOltToReseller(selectedOlt, selectedReseller);
      setSuccess('OLT assigned successfully!');
      setSelectedOlt('');
      setSelectedReseller('');
      onAssignmentComplete(); // Notify parent to refresh data
    } catch (err: any) {
      setError(err.message || 'Failed to assign OLT.');
    } finally {
      setIsLoading(false);
    }
  };

  const unassignedOlts = olts.filter(olt => !olt.resellerId || olt.resellerId === useAuth().user?.id); // Olts not assigned to any reseller or assigned to admin
  const sortedResellers = [...resellers].sort((a, b) => (a.resellerName || a.username).localeCompare(b.resellerName || b.username));
  const sortedOlts = [...olts].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mt-6 border border-gray-200">
      <h3 className="text-xl font-bold text-gray-900 mb-4">Assign OLT to Reseller</h3>
      <form onSubmit={handleAssignment} className="space-y-4">
        <div>
          <label htmlFor="olt-select" className="block text-sm font-medium text-gray-700">
            Select OLT
          </label>
          <select
            id="olt-select"
            value={selectedOlt}
            onChange={(e) => setSelectedOlt(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            disabled={isLoading}
          >
            <option value="">-- Select an OLT --</option>
            {sortedOlts.map((olt) => (
              <option key={olt.id} value={olt.id}>
                {olt.name} ({olt.resellerId ? `Assigned to ${resellers.find(r => r.id === olt.resellerId)?.resellerName || 'Admin'}` : 'Unassigned'})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="reseller-select" className="block text-sm font-medium text-gray-700">
            Select Reseller
          </label>
          <select
            id="reseller-select"
            value={selectedReseller}
            onChange={(e) => setSelectedReseller(e.target.value)}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            disabled={isLoading}
          >
            <option value="">-- Select a Reseller --</option>
            {sortedResellers.map((reseller) => (
              <option key={reseller.id} value={reseller.id}>
                {reseller.resellerName || reseller.username}
              </option>
            ))}
          </select>
        </div>
        {error && <p className="text-red-500 text-sm">{error}</p>}
        {success && <p className="text-green-600 text-sm">{success}</p>}
        <button
          type="submit"
          className="inline-flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={isLoading || !selectedOlt || !selectedReseller}
        >
          {isLoading ? 'Assigning...' : 'Assign OLT'}
        </button>
      </form>
    </div>
  );
};


const AdminResellerManagement: React.FC = () => {
  const [resellers, setResellers] = useState<User[]>([]);
  const [olts, setOlts] = useState<OLT[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchResellerData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      setResellers(getMockResellers().filter(u => u.role === UserRole.RESELLER));
      setOlts(await getOltData()); // Admin gets all OLTs
    } catch (err: any) {
      setError(err.message || 'Failed to load reseller data.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResellerData();
  }, [fetchResellerData]);

  if (isLoading) return <Spinner />;
  if (error) return <p className="text-red-500 text-center py-4">{error}</p>;

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Reseller Management</h2>

      <div className="mb-6">
        <h3 className="text-xl font-bold text-gray-800 mb-3">Registered Resellers</h3>
        {resellers.length === 0 ? (
          <p className="text-gray-600">No resellers registered.</p>
        ) : (
          <ul className="divide-y divide-gray-200 border rounded-md">
            {resellers.map(reseller => (
              <li key={reseller.id} className="p-4 flex justify-between items-center hover:bg-gray-50">
                <div className="flex flex-col">
                  <span className="font-medium text-gray-900">{reseller.resellerName || reseller.username}</span>
                  <span className="text-sm text-gray-500">Username: {reseller.username}</span>
                </div>
                <span className="text-sm text-gray-600">
                  OLTs: {olts.filter(olt => olt.resellerId === reseller.id).length}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AssignOltForm
        resellers={resellers}
        olts={olts}
        onAssignmentComplete={fetchResellerData}
      />

    </div>
  );
};

export default AdminResellerManagement;