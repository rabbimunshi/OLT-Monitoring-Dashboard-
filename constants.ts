export const POLLING_INTERVAL_MS = 5000; // Poll every 5 seconds for simulated data
export const OLT_COUNT = 3; // Number of simulated OLTs
export const PORTS_PER_OLT = 8; // Number of simulated ports per OLT
export const ONUS_PER_PORT_MAX = 16; // Max number of simulated ONUs per port
export const MAX_ALARMS_DISPLAYED = 50; // Max alarms to keep in memory/display

export const OLT_NAMES = ['OLT-HQ-01', 'OLT-Branch-A', 'OLT-Datacenter-B'];
export const OLT_LOCATIONS = ['Headquarters', 'Branch Office A', 'Data Center B'];
// Fix: Use 'as const' to ensure the type of PORT_TYPES is inferred as a tuple of literal strings.
export const PORT_TYPES = ['PON', 'Uplink'] as const;
export const ONU_NAMES = ['Home-User', 'Business-Client', 'Small-Office', 'Apartment-Unit'];
export const ALARM_MESSAGES = [
  'Fiber link down',
  'ONU offline',
  'High signal loss on port',
  'Power supply failure',
  'OLT CPU utilization high',
  'New ONU registered',
  'Software upgrade complete',
  'Port flapping detected',
  'Temperature warning',
];

// Mock User Data
export const ADMIN_USERNAME = 'admin';
export const ADMIN_PASSWORD = 'admin'; // In a real app, this would be hashed
export const ADMIN_ID = 'user-admin-123';

export const RESELLER_USERNAME = 'reseller';
export const RESELLER_PASSWORD = 'reseller'; // In a real app, this would be hashed
export const RESELLER_ID = 'user-reseller-456';
export const RESELLER_NAME = 'Example Reseller Corp.';