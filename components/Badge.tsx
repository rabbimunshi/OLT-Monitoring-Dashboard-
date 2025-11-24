import React from 'react';
import { OltStatus, PortStatus, OnuStatus, AlarmSeverity } from '../types';

interface BadgeProps {
  status: OltStatus | PortStatus | OnuStatus | AlarmSeverity;
}

const getBadgeClasses = (status: OltStatus | PortStatus | OnuStatus | AlarmSeverity): string => {
  switch (status) {
    case OltStatus.ONLINE:
    case PortStatus.UP:
    case OnuStatus.ONLINE:
    case AlarmSeverity.INFO:
      return 'bg-green-100 text-green-800';
    case OltStatus.OFFLINE:
    case PortStatus.DOWN:
    case OnuStatus.OFFLINE:
    case AlarmSeverity.CRITICAL:
      return 'bg-red-100 text-red-800';
    case OltStatus.WARNING:
    case PortStatus.WARNING:
    case OnuStatus.REGISTERING:
    case AlarmSeverity.WARNING:
    case AlarmSeverity.MAJOR:
      return 'bg-yellow-100 text-yellow-800';
    case AlarmSeverity.MINOR:
      return 'bg-orange-100 text-orange-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const Badge: React.FC<BadgeProps> = ({ status }) => {
  const classes = getBadgeClasses(status);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${classes}`}>
      {status.toUpperCase()}
    </span>
  );
};

export default Badge;
