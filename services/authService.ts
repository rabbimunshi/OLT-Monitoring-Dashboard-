import { User, UserRole } from '../types';
import { ADMIN_ID, ADMIN_PASSWORD, ADMIN_USERNAME, RESELLER_ID, RESELLER_PASSWORD, RESELLER_USERNAME, RESELLER_NAME } from '../constants';

const MOCK_USERS: User[] = [
  { id: ADMIN_ID, username: ADMIN_USERNAME, passwordHash: ADMIN_PASSWORD, role: UserRole.ADMIN },
  { id: RESELLER_ID, username: RESELLER_USERNAME, passwordHash: RESELLER_PASSWORD, role: UserRole.RESELLER, resellerName: RESELLER_NAME },
];

const LOCAL_STORAGE_KEY = 'currentUser';

export const login = (usernameInput: string, passwordInput: string): Promise<User | null> => {
  return new Promise((resolve) => {
    setTimeout(() => { // Simulate API call
      const user = MOCK_USERS.find(
        (u) => u.username === usernameInput && u.passwordHash === passwordInput
      );

      if (user) {
        // In a real app, you'd store a token, not the whole user object
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(user));
        resolve(user);
      } else {
        resolve(null);
      }
    }, 500);
  });
};

export const logout = (): Promise<void> => {
  return new Promise((resolve) => {
    setTimeout(() => { // Simulate API call
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      resolve();
    }, 200);
  });
};

export const getCurrentUser = (): User | null => {
  const userData = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (userData) {
    try {
      return JSON.parse(userData) as User;
    } catch (e) {
      console.error('Failed to parse user data from local storage', e);
      return null;
    }
  }
  return null;
};

export const getResellers = (): User[] => {
  return MOCK_USERS.filter(user => user.role === UserRole.RESELLER);
}
