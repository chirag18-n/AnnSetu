import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DonorDashboard } from './pages/DonorDashboard';
import { CreateDonationPage } from './pages/CreateDonationPage';
import { MyDonationsPage } from './pages/MyDonationsPage';
import { NgoDashboard } from './pages/NgoDashboard';
import { AvailableDonationsPage } from './pages/AvailableDonationsPage';
import { NgoClaimsPage } from './pages/NgoClaimsPage';
import { VolunteerDashboard } from './pages/VolunteerDashboard';
import { AvailableTasksPage } from './pages/AvailableTasksPage';
import { MyTasksPage } from './pages/MyTasksPage';
import { CommunityDistributionPage } from './pages/CommunityDistributionPage';
import { AboutPage } from './pages/AboutPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col bg-cream">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/auth" element={<Navigate to="/login" replace />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/community" element={<CommunityDistributionPage />} />

                <Route
                  path="/donor"
                  element={
                    <ProtectedRoute allowedRoles={['donor']}>
                      <DonorDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor/create"
                  element={
                    <ProtectedRoute allowedRoles={['donor', 'coordinator']}>
                      <CreateDonationPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/donor/donations"
                  element={
                    <ProtectedRoute allowedRoles={['donor', 'coordinator']}>
                      <MyDonationsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/ngo"
                  element={
                    <ProtectedRoute allowedRoles={['ngo']}>
                      <NgoDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/available"
                  element={
                    <ProtectedRoute allowedRoles={['ngo', 'coordinator']}>
                      <AvailableDonationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ngo/claims"
                  element={
                    <ProtectedRoute allowedRoles={['ngo', 'coordinator']}>
                      <NgoClaimsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/volunteer"
                  element={
                    <ProtectedRoute allowedRoles={['volunteer']}>
                      <VolunteerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/volunteer/available"
                  element={
                    <ProtectedRoute allowedRoles={['volunteer', 'coordinator']}>
                      <AvailableTasksPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/volunteer/tasks"
                  element={
                    <ProtectedRoute allowedRoles={['volunteer', 'coordinator']}>
                      <MyTasksPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
