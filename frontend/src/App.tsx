import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { VehiclesPage } from './pages/VehiclesPage';
import { FuelAnalyticsPage } from './pages/FuelAnalyticsPage';
import { PredictiveMaintenancePage } from './pages/PredictiveMaintenancePage';
import { DriverBehaviourPage } from './pages/DriverBehaviourPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { CostOptimizationPage } from './pages/CostOptimizationPage';
import { RoutesPage } from './pages/RoutesPage';
import { TyreBatteryPage } from './pages/TyreBatteryPage';
import { AlertsPage } from './pages/AlertsPage';
import { DataImportPage } from './pages/DataImportPage';
import { ReportsPage } from './pages/ReportsPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => (
  <AuthProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="vehicles" element={<VehiclesPage />} />
          <Route path="fuel-analytics" element={<FuelAnalyticsPage />} />
          <Route path="predictive-maintenance" element={<PredictiveMaintenancePage />} />
          <Route path="drivers" element={<DriverBehaviourPage />} />
          <Route path="recommendations" element={<RecommendationsPage />} />
          <Route path="cost-optimization" element={<CostOptimizationPage />} />
          <Route path="routes" element={<RoutesPage />} />
          <Route path="tyre-battery" element={<TyreBatteryPage />} />
          <Route path="alerts" element={<AlertsPage />} />
          <Route path="data-import" element={<DataImportPage />} />
          <Route path="reports" element={<ReportsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </AuthProvider>
);

export default App;
