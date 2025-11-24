import React from 'react';
import Header from './components/Header';
import LoginForm from './components/LoginForm';
import DashboardContent from './components/DashboardContent'; // Import the new DashboardContent
import { AuthProvider, useAuth } from './components/AuthContext';
import Spinner from './components/Spinner';
import { UserRole } from './types';

const AppContent: React.FC = () => {
  const { user, isLoadingAuth } = useAuth();

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!user) {
    return <LoginForm />;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <Header title="OLT Monitoring Dashboard" />
      {user.role === UserRole.ADMIN ? (
        <DashboardContent isAdminView={true} />
      ) : (
        <DashboardContent isAdminView={false} />
      )}
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;