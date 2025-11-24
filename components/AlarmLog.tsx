import React, { useState, useEffect, useCallback } from 'react';
import { Alarm, AlarmSeverity } from '../types';
import { getAlarms } from '../services/oltService';
import Badge from './Badge';
import Spinner from './Spinner';
import { POLLING_INTERVAL_MS, MAX_ALARMS_DISPLAYED } from '../constants';

const AlarmLog: React.FC = () => {
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [filterSeverity, setFilterSeverity] = useState<AlarmSeverity | 'all'>('all');

  const fetchAlarms = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const fetchedAlarms = await getAlarms();
      setAlarms(fetchedAlarms.slice(0, MAX_ALARMS_DISPLAYED)); // Limit number of alarms
    } catch (err) {
      setError('Failed to load alarms.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAlarms();
    const intervalId = setInterval(fetchAlarms, POLLING_INTERVAL_MS);
    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchAlarms]);

  const filteredAlarms = alarms.filter((alarm) =>
    filterSeverity === 'all' ? true : alarm.severity === filterSeverity
  );

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Alarm Log</h2>

      <div className="mb-4 flex items-center space-x-2">
        <label htmlFor="severityFilter" className="text-gray-700 font-medium">
          Filter by Severity:
        </label>
        <select
          id="severityFilter"
          value={filterSeverity}
          onChange={(e) => setFilterSeverity(e.target.value as AlarmSeverity | 'all')}
          className="block w-48 rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
        >
          <option value="all">All</option>
          {Object.values(AlarmSeverity).map((severity) => (
            <option key={severity} value={severity}>
              {severity.charAt(0).toUpperCase() + severity.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {isLoading && <Spinner />}
      {error && <p className="text-red-500 text-center">{error}</p>}
      {!isLoading && filteredAlarms.length === 0 && (
        <p className="text-gray-600 text-center">No alarms found matching the criteria.</p>
      )}

      {!isLoading && filteredAlarms.length > 0 && (
        <div className="overflow-x-auto max-h-96 custom-scrollbar"> {/* Added custom-scrollbar class */}
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Timestamp
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Severity
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Message
                </th>
                <th
                  scope="col"
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                >
                  Source
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAlarms.map((alarm) => (
                <tr key={alarm.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(alarm.timestamp).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <Badge status={alarm.severity} />
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {alarm.message}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {alarm.source}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AlarmLog;
