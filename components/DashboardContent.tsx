import React, { useState, useEffect, useCallback } from 'react';
import OltCard from './OltCard';
import OltDetailView from './OltDetailView';
import AlarmLog from './AlarmLog';
import Spinner from './Spinner';
import AddOltModal from './AddOltModal';
import ConfirmationModal from './ConfirmationModal';
import OltMap from './OltMap';
import AdminResellerManagement from './AdminResellerManagement'; // For Admin role
import { OLT, PartialOlt, UserRole } from '../types';
import { getOltData, addOlt, removeOlt, getMockResellers } from '../services/oltService';
import { POLLING_INTERVAL_MS } from '../constants';
import { useAuth } from './AuthContext';

interface DashboardContentProps {
  isAdminView: boolean;
}

const DashboardContent: React.FC<DashboardContentProps> = ({ isAdminView }) => {
  const { user } = useAuth();
  const [olts, setOlts] = useState<OLT[]>([]);
  const [selectedOltId, setSelectedOltId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [isConfirmRemoveModalOpen, setIsConfirmRemoveModalOpen] = useState<boolean>(false);
  const [isAddingOlt, setIsAddingOlt] = useState<boolean>(false);
  const [addOltError, setAddOltError] = useState<string | null>(null);
  const [isRemovingOlt, setIsRemovingOlt] = useState<boolean>(false);
  const [allResellers, setAllResellers] = useState(getMockResellers()); // Used to display reseller names

  const fetchOltData = useCallback(async () => {
    // Keep loading state true only if initial load or data is empty
    if (olts.length === 0) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const data = await getOltData();
      setOlts(data);
      // If a previously selected OLT no longer exists, clear selection
      if (selectedOltId && !data.some(olt => olt.id === selectedOltId)) {
        setSelectedOltId(null);
      }
    } catch (err) {
      setError('Failed to load OLT data.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedOltId, olts.length]);

  useEffect(() => {
    fetchOltData();
    const intervalId = setInterval(fetchOltData, POLLING_INTERVAL_MS);
    return () => clearInterval(intervalId);
  }, [fetchOltData]);

  const handleAddOlt = async (newOltDetails: PartialOlt) => {
    setIsAddingOlt(true);
    setAddOltError(null);
    try {
      await addOlt(newOltDetails);
      setIsAddModalOpen(false);
      fetchOltData(); // Refresh OLT list
    } catch (err: any) {
      setAddOltError(err.message || 'Failed to add OLT.');
      console.error(err);
    } finally {
      setIsAddingOlt(false);
    }
  };

  const handleRemoveOlt = async () => {
    if (!selectedOltId) return;

    setIsRemovingOlt(true);
    try {
      await removeOlt(selectedOltId);
      setSelectedOltId(null); // Clear selection after removal
      setIsConfirmRemoveModalOpen(false);
      fetchOltData(); // Refresh OLT list
    } catch (err: any) {
      setError(err.message || 'Failed to remove OLT.'); // Display generic error on main page
      console.error(err);
    } finally {
      setIsRemovingOlt(false);
    }
  };

  const selectedOlt = olts.find((olt) => olt.id === selectedOltId);
  const canRemoveSelectedOlt = selectedOlt && (user?.role === UserRole.ADMIN || (user?.role === UserRole.RESELLER && selectedOlt.resellerId === user?.id));

  return (
    <main className="container mx-auto p-4 lg:p-8">
      <h2 className="text-3xl font-bold text-gray-800 mb-6">
        {isAdminView ? 'Admin Dashboard' : 'My OLTs Overview'}
      </h2>

      <div className="flex justify-end space-x-4 mb-6">
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center px-4 py-2 bg-blue-600 text-white font-medium rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          aria-label="Add new OLT"
        >
          <svg
            className="h-5 w-5 mr-2"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add OLT
        </button>
        <button
          onClick={() => setIsConfirmRemoveModalOpen(true)}
          disabled={!selectedOltId || isRemovingOlt || !canRemoveSelectedOlt}
          className="flex items-center px-4 py-2 bg-red-600 text-white font-medium rounded-md shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label={`Remove selected OLT: ${selectedOlt?.name || 'None'}`}
          aria-disabled={!selectedOltId || isRemovingOlt || !canRemoveSelectedOlt}
        >
          <svg
            className="h-5 w-5 mr-2"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
          Remove Selected OLT
        </button>
      </div>

      {isLoading && <Spinner />}
      {error && <p className="text-red-500 text-center text-lg">{error}</p>}

      {!isLoading && olts.length === 0 && (
        <p className="text-gray-600 text-center text-lg mt-8">
          No OLTs found. Use the "Add OLT" button to get started.
        </p>
      )}

      {!isLoading && olts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
          {olts.map((olt) => (
            <OltCard
              key={olt.id}
              olt={olt}
              onSelect={setSelectedOltId}
              isSelected={selectedOltId === olt.id}
              resellerName={allResellers.find(r => r.id === olt.resellerId)?.resellerName}
            />
          ))}
        </div>
      )}

      {/* Google Map Section */}
      <OltMap olts={olts} showAllOlts={isAdminView} />

      {selectedOlt && <OltDetailView olt={selectedOlt} />}

      <AlarmLog />

      {isAdminView && <AdminResellerManagement />}

      <AddOltModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={handleAddOlt}
        isLoading={isAddingOlt}
        error={addOltError}
      />

      <ConfirmationModal
        isOpen={isConfirmRemoveModalOpen}
        onClose={() => setIsConfirmRemoveModalOpen(false)}
        onConfirm={handleRemoveOlt}
        title="Remove OLT"
        message={`Are you sure you want to remove OLT "${selectedOlt?.name || 'N/A'}"? This action cannot be undone.`}
        confirmText="Remove"
        isLoading={isRemovingOlt}
      />
    </main>
  );
};

export default DashboardContent;