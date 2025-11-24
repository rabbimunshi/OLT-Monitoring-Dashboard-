import React from 'react';
import { OLT } from '../types';
import Badge from './Badge';

interface OltCardProps {
  olt: OLT;
  onSelect: (oltId: string) => void;
  isSelected: boolean;
  resellerName?: string; // New prop to display reseller name
}

const OltCard: React.FC<OltCardProps> = ({ olt, onSelect, isSelected, resellerName }) => {
  const cardClasses = isSelected
    ? 'border-blue-500 ring-2 ring-blue-500'
    : 'border-gray-200 hover:border-blue-300';

  return (
    <div
      className={`bg-white rounded-lg shadow-md p-6 border transition-all duration-200 cursor-pointer
        ${cardClasses}`}
      onClick={() => onSelect(olt.id)}
    >
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-xl font-semibold text-gray-900">{olt.name}</h3>
        <Badge status={olt.status} />
      </div>
      <p className="text-gray-600 text-sm mb-2">
        <span className="font-medium">IP:</span> {olt.ipAddress}
      </p>
      <p className="text-gray-600 text-sm mb-2">
        <span className="font-medium">Location:</span> {olt.location}
      </p>
      {resellerName && (
        <p className="text-gray-600 text-sm mb-2">
          <span className="font-medium">Reseller:</span> {resellerName}
        </p>
      )}
      <div className="grid grid-cols-2 gap-y-1 gap-x-4 mt-4 text-gray-700 text-sm">
        <div>
          <span className="font-medium">Ports:</span> {olt.activePorts} / {olt.totalPorts}
        </div>
        <div>
          <span className="font-medium">ONUs:</span> {olt.onlineOnus} / {olt.totalOnus}
        </div>
        <div className="col-span-2">
          <span className="font-medium">Uptime:</span> {olt.uptime}
        </div>
      </div>
    </div>
  );
};

export default OltCard;