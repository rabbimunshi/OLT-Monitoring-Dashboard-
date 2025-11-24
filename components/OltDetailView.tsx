import React, { useState, useEffect, useCallback } from 'react';
import { OLT, Port, ONU, PppoeUser } from '../types';
import { getPortsByOlt, getOnusByPort } from '../services/oltService';
import Badge from './Badge';
import Spinner from './Spinner';
import { POLLING_INTERVAL_MS } from '../constants';

interface OltDetailViewProps {
  olt: OLT;
}

interface PortWithOnus extends Port {
  onus: ONU[];
  isLoadingOnus: boolean;
  errorOnus: string | null;
}

const formatDowntime = (downtimeStart: string | null): string => {
  if (!downtimeStart) return 'N/A';
  const start = new Date(downtimeStart);
  const now = new Date();
  const diffMs = now.getTime() - start.getTime();

  const seconds = Math.floor(diffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  const remainingHours = hours % 24;
  const remainingMinutes = minutes % 60;
  const remainingSeconds = seconds % 60;

  if (days > 0) return `${days}d ${remainingHours}h ${remainingMinutes}m`;
  if (hours > 0) return `${remainingHours}h ${remainingMinutes}m ${remainingSeconds}s`;
  if (minutes > 0) return `${remainingMinutes}m ${remainingSeconds}s`;
  return `${remainingSeconds}s`;
};

const OltDetailView: React.FC<OltDetailViewProps> = ({ olt }) => {
  const [ports, setPorts] = useState<PortWithOnus[]>([]);
  const [isLoadingPorts, setIsLoadingPorts] = useState<boolean>(true);
  const [errorPorts, setErrorPorts] = useState<string | null>(null);
  const [expandedPorts, setExpandedPorts] = useState<Set<string>>(new Set());
  const [expandedOnuPppoe, setExpandedOnuPppoe] = useState<Set<string>>(new Set());


  const fetchPortsAndOnus = useCallback(async () => {
    setIsLoadingPorts(true);
    setErrorPorts(null);
    try {
      const fetchedPorts = await getPortsByOlt(olt.id);
      const portsWithOnus: PortWithOnus[] = fetchedPorts.map(port => ({
        ...port,
        onus: [],
        isLoadingOnus: false,
        errorOnus: null,
      }));
      setPorts(portsWithOnus);
    } catch (err) {
      setErrorPorts('Failed to load OLT ports.');
      console.error(err);
    } finally {
      setIsLoadingPorts(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olt.id]);

  const fetchOnusForPort = useCallback(async (portId: string) => {
    setPorts(prevPorts => prevPorts.map(p =>
      p.id === portId ? { ...p, isLoadingOnus: true, errorOnus: null } : p
    ));
    try {
      const fetchedOnus = await getOnusByPort(portId);
      setPorts(prevPorts => prevPorts.map(p =>
        p.id === portId ? { ...p, onus: fetchedOnus, isLoadingOnus: false } : p
      ));
    } catch (err) {
      setPorts(prevPorts => prevPorts.map(p =>
        p.id === portId ? { ...p, errorOnus: 'Failed to load ONUs for this port', isLoadingOnus: false } : p
      ));
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchPortsAndOnus();
    const intervalId = setInterval(fetchPortsAndOnus, POLLING_INTERVAL_MS);
    return () => clearInterval(intervalId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olt.id, fetchPortsAndOnus]);

  const togglePortExpansion = (portId: string) => {
    setExpandedPorts(prev => {
      const newSet = new Set(prev);
      if (newSet.has(portId)) {
        newSet.delete(portId);
        // Also collapse any expanded ONU PPPoE details within this port
        setExpandedOnuPppoe(prevPppoe => {
          const newPppoeSet = new Set(prevPppoe);
          ports.find(p => p.id === portId)?.onus.forEach(onu => newPppoeSet.delete(onu.id));
          return newPppoeSet;
        });
      } else {
        newSet.add(portId);
        // Fetch ONUs only when expanding
        const portToExpand = ports.find(p => p.id === portId);
        if (portToExpand && portToExpand.onus.length === 0 && !portToExpand.isLoadingOnus && !portToExpand.errorOnus) {
          fetchOnusForPort(portId);
        }
      }
      return newSet;
    });
  };

  const toggleOnuPppoeExpansion = (onuId: string) => {
    setExpandedOnuPppoe(prev => {
      const newSet = new Set(prev);
      if (newSet.has(onuId)) {
        newSet.delete(onuId);
      } else {
        newSet.add(onuId);
      }
      return newSet;
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        {olt.name} Details
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6 text-gray-700">
        <div>
          <span className="font-semibold">IP Address:</span> {olt.ipAddress}
        </div>
        <div>
          <span className="font-semibold">Location:</span> {olt.location}
        </div>
        <div>
          <span className="font-semibold">Status:</span>{' '}
          <Badge status={olt.status} />
        </div>
        <div>
          <span className="font-semibold">Uptime:</span> {olt.uptime}
        </div>
        <div>
          <span className="font-semibold">Total Ports:</span> {olt.totalPorts}
        </div>
        <div>
          <span className="font-semibold">Active Ports:</span> {olt.activePorts}
        </div>
        <div>
          <span className="font-semibold">Total ONUs:</span> {olt.totalOnus}
        </div>
        <div>
          <span className="font-semibold">Online ONUs:</span> {olt.onlineOnus}
        </div>
      </div>

      <h3 className="text-xl font-bold text-gray-900 mb-4">Ports</h3>
      {isLoadingPorts && <Spinner />}
      {errorPorts && <p className="text-red-500 text-center">{errorPorts}</p>}
      {!isLoadingPorts && ports.length === 0 && (
        <p className="text-gray-600 text-center">No ports found for this OLT.</p>
      )}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Port
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Type
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Status
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Speed
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Connected ONUs
              </th>
              <th
                scope="col"
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                Action
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {ports.map((port) => (
              <React.Fragment key={port.id}>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {port.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {port.type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <Badge status={port.status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {port.speed || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {port.connectedOnusCount !== undefined ? port.connectedOnusCount : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {port.type === 'PON' && port.connectedOnusCount !== 0 && (
                      <button
                        onClick={() => togglePortExpansion(port.id)}
                        className="text-blue-600 hover:text-blue-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        {expandedPorts.has(port.id) ? 'Collapse ONUs' : 'View ONUs'}
                      </button>
                    )}
                  </td>
                </tr>
                {expandedPorts.has(port.id) && port.type === 'PON' && (
                  <tr>
                    <td colSpan={6} className="px-0 py-0">
                      <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
                        <h4 className="text-md font-semibold text-gray-800 mb-2">Connected ONUs for {port.name}</h4>
                        {port.isLoadingOnus && <Spinner />}
                        {port.errorOnus && <p className="text-red-500">{port.errorOnus}</p>}
                        {!port.isLoadingOnus && port.onus.length === 0 && (
                          <p className="text-gray-600">No ONUs connected to this port.</p>
                        )}
                        {!port.isLoadingOnus && port.onus.length > 0 && (
                          <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 mt-2">
                              <thead className="bg-gray-100">
                                <tr>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">Name</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">Serial</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">MAC Address</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">Brand</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">Status</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">Signal (dBm)</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">Distance (km)</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">Downtime</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">Last Seen</th>
                                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-600 uppercase">PPPoE Users</th>
                                </tr>
                              </thead>
                              <tbody className="bg-white divide-y divide-gray-100">
                                {port.onus.map(onu => (
                                  <React.Fragment key={onu.id}>
                                    <tr>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-900">{onu.name}</td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">{onu.serialNumber}</td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">{onu.macAddress}</td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">{onu.brand}</td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600"><Badge status={onu.status} /></td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">{onu.signalStrengthDbm}</td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">{onu.distanceKm}</td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">{formatDowntime(onu.downtimeStart)}</td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">{new Date(onu.lastSeen).toLocaleString()}</td>
                                      <td className="px-4 py-2 whitespace-nowrap text-sm text-gray-600">
                                        {onu.pppoeUsers && onu.pppoeUsers.length > 0 ? (
                                          <button
                                            onClick={() => toggleOnuPppoeExpansion(onu.id)}
                                            className="text-blue-600 hover:text-blue-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 text-xs"
                                          >
                                            {expandedOnuPppoe.has(onu.id) ? 'Hide PPPoE' : `View ${onu.pppoeUsers.length} PPPoE`}
                                          </button>
                                        ) : 'N/A'}
                                      </td>
                                    </tr>
                                    {expandedOnuPppoe.has(onu.id) && onu.pppoeUsers.length > 0 && (
                                      <tr className="bg-gray-100">
                                        <td colSpan={10} className="px-4 py-2">
                                          <div className="ml-8 my-2 p-3 bg-white rounded-md shadow-sm">
                                            <h5 className="text-sm font-semibold text-gray-800 mb-2">PPPoE Users for {onu.name}</h5>
                                            <table className="min-w-full divide-y divide-gray-200">
                                              <thead className="bg-gray-50">
                                                <tr>
                                                  <th className="px-3 py-1 text-left text-xs font-medium text-gray-600 uppercase">Username</th>
                                                  <th className="px-3 py-1 text-left text-xs font-medium text-gray-600 uppercase">IP Address</th>
                                                  <th className="px-3 py-1 text-left text-xs font-medium text-gray-600 uppercase">Connected Since</th>
                                                </tr>
                                              </thead>
                                              <tbody className="bg-white divide-y divide-gray-100">
                                                {onu.pppoeUsers.map((pppoeUser, idx) => (
                                                  <tr key={idx}>
                                                    <td className="px-3 py-1 whitespace-nowrap text-sm text-gray-900">{pppoeUser.username}</td>
                                                    <td className="px-3 py-1 whitespace-nowrap text-sm text-gray-600">{pppoeUser.ipAddress}</td>
                                                    <td className="px-3 py-1 whitespace-nowrap text-sm text-gray-600">{new Date(pppoeUser.connectedSince).toLocaleString()}</td>
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                  </React.Fragment>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default OltDetailView;