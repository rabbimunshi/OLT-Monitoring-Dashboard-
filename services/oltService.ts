import {
  OLT,
  Port,
  ONU,
  Alarm,
  OltStatus,
  PortStatus,
  OnuStatus,
  AlarmSeverity,
  PartialOlt,
  PppoeUser,
  UserRole,
  User,
} from '../types';
import {
  OLT_COUNT,
  PORTS_PER_OLT,
  ONUS_PER_PORT_MAX,
  OLT_NAMES,
  OLT_LOCATIONS,
  PORT_TYPES,
  ONU_NAMES,
  ALARM_MESSAGES,
  ADMIN_ID,
  RESELLER_ID,
  RESELLER_NAME,
  // Fix: Import missing constants for admin and reseller user data
  ADMIN_USERNAME,
  ADMIN_PASSWORD,
  RESELLER_USERNAME,
  RESELLER_PASSWORD,
} from '../constants';
import { getCurrentUser } from './authService'; // Import authService to get current user

const randomInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const generateId = (prefix: string): string =>
  `${prefix}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

// Mock geographical coordinates for predefined locations
const LOCATION_COORDS: { [key: string]: { latitude: number; longitude: number } } = {
  'Headquarters': { latitude: 34.052235, longitude: -118.243683 }, // Los Angeles
  'Branch Office A': { latitude: 37.774929, longitude: -122.419418 }, // San Francisco
  'Data Center B': { latitude: 40.712776, longitude: -74.005974 }, // New York
  'Remote Site C': { latitude: 33.448376, longitude: -112.074036 }, // Phoenix
  'Regional Hub D': { latitude: 29.760427, longitude: -95.369804 }, // Houston
  'Southeast Office E': { latitude: 33.748997, longitude: -84.387985 }, // Atlanta
  'Midwest Facility F': { latitude: 41.878113, longitude: -87.629799 }, // Chicago
};

const ONU_BRANDS = ['Huawei', 'ZTE', 'FiberHome', 'Alcatel', 'DZS'];

let mockOltData: OLT[] = [];
let mockPortData: Port[] = [];
let mockOnuData: ONU[] = [];
let mockAlarmData: Alarm[] = [];

// Fix: Add the missing generateRandomAlarm function
const generateRandomAlarm = (): Alarm => {
  const severities = Object.values(AlarmSeverity);
  const randomSeverity = severities[randomInt(0, severities.length - 1)];
  const randomMessage = ALARM_MESSAGES[randomInt(0, ALARM_MESSAGES.length - 1)];

  // Randomly pick an OLT, Port, or ONU as a source if data exists
  let sourceId = 'System';
  const allPossibleSources = [
    ...mockOltData.map(olt => olt.id),
    ...mockPortData.map(port => port.id),
    ...mockOnuData.map(onu => onu.id),
  ];
  if (allPossibleSources.length > 0) {
    sourceId = allPossibleSources[randomInt(0, allPossibleSources.length - 1)];
  }

  return {
    id: generateId('ALARM'),
    timestamp: new Date(Date.now() - randomInt(0, 7 * 24 * 60 * 60 * 1000)).toISOString(), // Last 7 days
    severity: randomSeverity,
    message: randomMessage,
    source: sourceId,
  };
};

const generateMacAddress = (): string => {
  const hexDigits = '0123456789ABCDEF';
  let mac = '';
  for (let i = 0; i < 6; i++) {
    mac += hexDigits[randomInt(0, 15)];
    mac += hexDigits[randomInt(0, 15)];
    if (i < 5) {
      mac += ':';
    }
  }
  return mac;
};

const generatePppoeUsers = (count: number): PppoeUser[] => {
  const users: PppoeUser[] = [];
  for (let i = 0; i < count; i++) {
    users.push({
      username: `user${randomInt(1000, 9999)}`,
      ipAddress: `10.0.${randomInt(0, 255)}.${randomInt(1, 254)}`,
      connectedSince: new Date(Date.now() - randomInt(0, 24 * 60 * 60 * 1000)).toISOString(), // Connected within last 24 hours
    });
  }
  return users;
};

const generateOltWithChildren = (
  name: string,
  ipAddress: string,
  location: string,
  resellerId?: string, // Added resellerId
): { olt: OLT; ports: Port[]; onus: ONU[] } => {
  const oltId = generateId('OLT');
  const coords = LOCATION_COORDS[location] || { latitude: randomInt(25, 45) + Math.random(), longitude: randomInt(-125, -70) + Math.random() }; // Fallback to random if location not found

  const olt: OLT = {
    id: oltId,
    name: name,
    ipAddress: ipAddress,
    location: location,
    latitude: coords.latitude,
    longitude: coords.longitude,
    status: OltStatus.ONLINE,
    uptime: `${randomInt(1, 30)}d ${randomInt(0, 23)}h`,
    totalPorts: PORTS_PER_OLT,
    activePorts: 0, // Will be calculated after ports are generated
    totalOnus: 0, // Will be calculated after ONUs are generated
    onlineOnus: 0, // Will be calculated after ONUs are generated
    resellerId: resellerId, // Assign resellerId
  };

  const generatedPorts: Port[] = [];
  const generatedOnus: ONU[] = [];

  let activePortsCount = 0;
  let totalOnusForOlt = 0;
  let onlineOnusForOlt = 0;

  for (let j = 0; j < PORTS_PER_OLT; j++) {
    const portId = generateId('PORT');
    const portType = PORT_TYPES[j % PORT_TYPES.length];
    const portStatus = j < PORTS_PER_OLT * 0.95 // Most ports are up
      ? PortStatus.UP
      : (randomInt(0, 1) === 0 ? PortStatus.DOWN : PortStatus.WARNING);

    if (portStatus === PortStatus.UP) {
      activePortsCount++;
    }

    const port: Port = {
      id: portId,
      oltId: oltId,
      name: `Port-${j + 1} (${portType})`,
      type: portType,
      status: portStatus,
      speed: portType === 'Uplink' ? `${randomInt(1, 10)}Gbps` : undefined,
      connectedOnusCount: 0, // Will be calculated
    };
    generatedPorts.push(port);

    let connectedOnusCount = 0;
    if (portStatus === PortStatus.UP && portType === 'PON') { // Only PON ports have ONUs
      connectedOnusCount = randomInt(0, ONUS_PER_PORT_MAX);
      port.connectedOnusCount = connectedOnusCount;

      for (let k = 0; k < connectedOnusCount; k++) {
        const onuId = generateId('ONU');
        const onuStatus = randomInt(0, 10) < 9 ? OnuStatus.ONLINE : OnuStatus.OFFLINE;
        const onu: ONU = {
          id: onuId,
          oltId: oltId,
          portId: portId,
          serialNumber: `ONU-${Math.random().toString(36).substr(2, 12).toUpperCase()}`,
          name: `${ONU_NAMES[k % ONU_NAMES.length]}-${randomInt(100, 999)}`,
          status: onuStatus,
          macAddress: generateMacAddress(), // Generated MAC address
          brand: ONU_BRANDS[randomInt(0, ONU_BRANDS.length - 1)], // Random brand
          signalStrengthDbm: randomInt(-28, -15), // Typical GPON signal range
          distanceKm: parseFloat((Math.random() * 20).toFixed(2)), // Random distance from 0 to 20 km
          downtimeStart: onuStatus === OnuStatus.OFFLINE ? new Date(Date.now() - randomInt(0, 3 * 24 * 60 * 60 * 1000)).toISOString() : null, // Downtime up to 3 days
          pppoeUsers: onuStatus === OnuStatus.ONLINE && randomInt(0, 100) < 70 ? generatePppoeUsers(randomInt(1, 3)) : [], // 70% chance of 1-3 PPPoE users for online ONUs
          lastSeen: new Date(Date.now() - randomInt(0, 3600000)).toISOString(),
        };
        generatedOnus.push(onu);
        totalOnusForOlt++;
        if (onuStatus === OnuStatus.ONLINE) {
          onlineOnusForOlt++;
        }
      }
    }
  }
  olt.activePorts = activePortsCount;
  olt.totalOnus = totalOnusForOlt;
  olt.onlineOnus = onlineOnusForOlt;
  // Update OLT status based on its children
  if (activePortsCount < olt.totalPorts * 0.9 || onlineOnusForOlt < totalOnusForOlt * 0.9) {
    olt.status = OltStatus.WARNING;
  }

  return { olt, ports: generatedPorts, onus: generatedOnus };
};

const generateInitialData = (): void => {
  mockOltData = [];
  mockPortData = [];
  mockOnuData = [];

  const locations = Object.keys(LOCATION_COORDS);
  for (let i = 0; i < OLT_COUNT; i++) {
    const location = locations[i % locations.length];
    const oltName = OLT_NAMES[i % OLT_NAMES.length];
    const ipAddress = `192.168.${randomInt(0, 255)}.${randomInt(1, 254)}`;

    // Assign first OLT to Admin, second to Reseller, third to Admin, etc.
    const assignedResellerId = i % 2 === 0 ? ADMIN_ID : RESELLER_ID;

    const { olt, ports, onus } = generateOltWithChildren(oltName, ipAddress, location, assignedResellerId);
    mockOltData.push(olt);
    mockPortData.push(...ports);
    mockOnuData.push(...onus);
  }

  // Generate some initial alarms
  for (let i = 0; i < 5; i++) {
    mockAlarmData.push(generateRandomAlarm());
  }
};

const simulateUpdates = (): void => {
  // Simulate OLT status changes
  mockOltData = mockOltData.map((olt) => {
    if (randomInt(0, 100) < 5) { // 5% chance of status change
      const newStatus = Object.values(OltStatus)[randomInt(0, Object.values(OltStatus).length - 1)];
      if (newStatus !== olt.status) {
        mockAlarmData.unshift({
          id: generateId('ALARM'),
          timestamp: new Date().toISOString(),
          severity: newStatus === OltStatus.OFFLINE ? AlarmSeverity.CRITICAL : (newStatus === OltStatus.WARNING ? AlarmSeverity.MAJOR : AlarmSeverity.INFO),
          message: `OLT ${olt.name} changed status to ${newStatus.toUpperCase()}`,
          source: olt.id,
        });
      }
      return { ...olt, status: newStatus };
    }
    return olt;
  });

  // Simulate Port status changes
  mockPortData = mockPortData.map((port) => {
    if (randomInt(0, 100) < 3) { // 3% chance of status change
      const newStatus = Object.values(PortStatus)[randomInt(0, Object.values(PortStatus).length - 1)];
      if (newStatus !== port.status) {
        mockAlarmData.unshift({
          id: generateId('ALARM'),
          timestamp: new Date().toISOString(),
          severity: newStatus === PortStatus.DOWN ? AlarmSeverity.MAJOR : (newStatus === PortStatus.WARNING ? AlarmSeverity.MINOR : AlarmSeverity.INFO),
          message: `Port ${port.name} on OLT ${port.oltId} changed status to ${newStatus.toUpperCase()}`,
          source: port.id,
        });
      }
      return { ...port, status: newStatus };
    }
    return port;
  });

  // Simulate ONU status changes and signal fluctuations
  mockOnuData = mockOnuData.map((onu) => {
    let updatedOnu = { ...onu };
    if (randomInt(0, 100) < 8) { // 8% chance of status change
      const newStatus = Object.values(OnuStatus)[randomInt(0, Object.values(OnuStatus).length - 1)];
      
      if (newStatus !== onu.status) {
        mockAlarmData.unshift({
          id: generateId('ALARM'),
          timestamp: new Date().toISOString(),
          severity: newStatus === OnuStatus.OFFLINE ? AlarmSeverity.CRITICAL : (newStatus === OnuStatus.REGISTERING ? AlarmSeverity.WARNING : AlarmSeverity.INFO),
          message: `ONU ${onu.name} (SN: ${onu.serialNumber}) changed status to ${newStatus.toUpperCase()}`,
          source: onu.id,
        });
        updatedOnu = { ...updatedOnu, status: newStatus };

        // Update downtimeStart based on status change
        if (newStatus === OnuStatus.OFFLINE) {
          updatedOnu.downtimeStart = new Date().toISOString();
        } else {
          updatedOnu.downtimeStart = null;
        }
      }
      updatedOnu.lastSeen = new Date().toISOString(); // Always update last seen for activity
    }
    // Simulate signal strength fluctuation for online ONUs
    if (updatedOnu.status === OnuStatus.ONLINE && randomInt(0, 100) < 20) {
      updatedOnu = { ...updatedOnu, signalStrengthDbm: updatedOnu.signalStrengthDbm + randomInt(-1, 1) };
      if (updatedOnu.signalStrengthDbm > -10 || updatedOnu.signalStrengthDbm < -30) {
        // Trigger a warning if signal strength is out of optimal range
        if (randomInt(0, 100) < 10) { // Avoid spamming warnings too much
          mockAlarmData.unshift({
            id: generateId('ALARM'),
            timestamp: new Date().toISOString(),
            severity: AlarmSeverity.WARNING,
            message: `ONU ${onu.name} (SN: ${onu.serialNumber}) has signal strength ${updatedOnu.signalStrengthDbm}dBm (outside optimal range)`,
            source: onu.id,
          });
        }
      }
    }
    return updatedOnu;
  });

  // Add a new random alarm periodically
  if (randomInt(0, 100) < 20) { // 20% chance to add a new alarm each update cycle
    mockAlarmData.unshift(generateRandomAlarm());
  }
};

generateInitialData();

export const getOltData = (): Promise<OLT[]> => {
  simulateUpdates(); // Simulate updates on each fetch for a 'real-time' feel
  const currentUser = getCurrentUser();
  if (!currentUser) {
    return Promise.resolve([]); // Not logged in, no OLTs to show
  }

  if (currentUser.role === UserRole.ADMIN) {
    return Promise.resolve(mockOltData); // Admin sees all OLTs
  } else if (currentUser.role === UserRole.RESELLER) {
    // Reseller sees only OLTs assigned to them (or unassigned if no specific assignment logic)
    return Promise.resolve(mockOltData.filter(olt => olt.resellerId === currentUser.id));
  }
  return Promise.resolve([]);
};

export const getOltDetails = (oltId: string): Promise<OLT | undefined> => {
  const currentUser = getCurrentUser();
  if (!currentUser) return Promise.resolve(undefined);

  const olt = mockOltData.find((olt) => olt.id === oltId);
  if (olt) {
    if (currentUser.role === UserRole.ADMIN) {
      return Promise.resolve(olt);
    } else if (currentUser.role === UserRole.RESELLER && olt.resellerId === currentUser.id) {
      return Promise.resolve(olt);
    }
  }
  return Promise.resolve(undefined);
};

export const getPortsByOlt = (oltId: string): Promise<Port[]> => {
  return Promise.resolve(mockPortData.filter((port) => port.oltId === oltId));
};

export const getOnusByPort = (portId: string): Promise<ONU[]> => {
  return Promise.resolve(mockOnuData.filter((onu) => onu.portId === portId));
};

export const getAlarms = (): Promise<Alarm[]> => {
  const currentUser = getCurrentUser();
  if (!currentUser) return Promise.resolve([]);

  let alarmsToDisplay = mockAlarmData;

  // Filter alarms if not an admin, to only show alarms related to owned OLTs
  if (currentUser.role === UserRole.RESELLER) {
    const userOltIds = mockOltData.filter(olt => olt.resellerId === currentUser.id).map(olt => olt.id);
    alarmsToDisplay = alarmsToDisplay.filter(alarm => {
      // Check if the alarm source is an OLT, Port, or ONU belonging to the reseller
      const isOltSource = userOltIds.includes(alarm.source);
      const isPortSource = mockPortData.some(port => port.id === alarm.source && userOltIds.includes(port.oltId));
      const isOnuSource = mockOnuData.some(onu => onu.id === alarm.source && userOltIds.includes(onu.oltId));
      return isOltSource || isPortSource || isOnuSource || alarm.source === 'System'; // System alarms are generic
    });
  }

  // Sort alarms by timestamp descending
  return Promise.resolve(alarmsToDisplay.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
};

export const addOlt = (newOlt: PartialOlt): Promise<OLT> => {
  return new Promise((resolve) => {
    setTimeout(() => { // Simulate API call delay
      const currentUser = getCurrentUser();
      if (!currentUser) {
        throw new Error('User not authenticated to add OLT.');
      }

      let assignedResellerId: string | undefined = newOlt.resellerId;

      if (currentUser.role === UserRole.RESELLER) {
        // If a reseller is adding, automatically assign to them
        assignedResellerId = currentUser.id;
      } else if (currentUser.role === UserRole.ADMIN && !newOlt.resellerId) {
        // If admin adding without specific reseller, assign to admin
        assignedResellerId = currentUser.id;
      }

      const { olt, ports, onus } = generateOltWithChildren(newOlt.name, newOlt.ipAddress, newOlt.location, assignedResellerId);
      mockOltData.push(olt);
      mockPortData.push(...ports);
      mockOnuData.push(...onus);
      mockAlarmData.unshift({
        id: generateId('ALARM'),
        timestamp: new Date().toISOString(),
        severity: AlarmSeverity.INFO,
        message: `New OLT ${olt.name} (${olt.ipAddress}) added to the system. ${assignedResellerId ? `(Assigned to ${assignedResellerId === ADMIN_ID ? 'Admin' : RESELLER_NAME})` : ''}`,
        source: olt.id,
      });
      resolve(olt);
    }, randomInt(500, 1500));
  });
};

export const removeOlt = (oltId: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => { // Simulate API call delay
      const currentUser = getCurrentUser();
      if (!currentUser) {
        reject(new Error('User not authenticated to remove OLT.'));
        return;
      }

      const oltToRemove = mockOltData.find(olt => olt.id === oltId);
      if (!oltToRemove) {
        reject(new Error(`OLT with ID ${oltId} not found.`));
        return;
      }

      // Authorization check
      if (currentUser.role === UserRole.RESELLER && oltToRemove.resellerId !== currentUser.id) {
        reject(new Error('Unauthorized: You can only remove your own OLTs.'));
        return;
      }

      const initialOltCount = mockOltData.length;
      mockOltData = mockOltData.filter(olt => olt.id !== oltId);
      if (mockOltData.length === initialOltCount) {
        reject(new Error(`OLT with ID ${oltId} not found after filter (internal error).`));
        return;
      }

      // Remove associated ports and ONUs
      mockPortData = mockPortData.filter(port => port.oltId !== oltId);
      mockOnuData = mockOnuData.filter(onu => onu.oltId !== oltId);

      mockAlarmData.unshift({
        id: generateId('ALARM'),
        timestamp: new Date().toISOString(),
        severity: AlarmSeverity.MAJOR,
        message: `OLT ${oltToRemove.name} (ID: ${oltId}) removed from the system.`,
        source: 'System',
      });
      resolve();
    }, randomInt(500, 1500));
  });
};

// Mock function for reseller management (Admin-only)
export const getMockResellers = (): User[] => {
  return [
    // Fix: Use the imported ADMIN_USERNAME and ADMIN_PASSWORD
    { id: ADMIN_ID, username: ADMIN_USERNAME, passwordHash: ADMIN_PASSWORD, role: UserRole.ADMIN },
    // Fix: Use the imported RESELLER_USERNAME and RESELLER_PASSWORD
    { id: RESELLER_ID, username: RESELLER_USERNAME, passwordHash: RESELLER_PASSWORD, role: UserRole.RESELLER, resellerName: RESELLER_NAME },
  ];
};

export const assignOltToReseller = (oltId: string, resellerId: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const oltIndex = mockOltData.findIndex(olt => olt.id === oltId);
      if (oltIndex === -1) {
        reject(new Error(`OLT with ID ${oltId} not found.`));
        return;
      }
      mockOltData[oltIndex] = { ...mockOltData[oltIndex], resellerId: resellerId };
      mockAlarmData.unshift({
        id: generateId('ALARM'),
        timestamp: new Date().toISOString(),
        severity: AlarmSeverity.INFO,
        message: `OLT ${mockOltData[oltIndex].name} assigned to reseller ${resellerId}.`,
        source: oltId,
      });
      resolve();
    }, randomInt(200, 800));
  });
};