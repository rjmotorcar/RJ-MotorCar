import { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { BookingDraftProvider } from '@/context/BookingDraftContext';
import { NotificationProvider } from '@/context/NotificationContext';
import { SiteSettingsProvider } from '@/context/SiteSettingsContext';
import { PublicLayout } from '@/layouts/PublicLayout';
import { PortalLayout } from '@/layouts/PortalLayout';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PublicSectionGuard } from '@/components/auth/PublicSectionGuard';

const HomePage = lazy(() => import('@/pages/public/HomePage'));
const VehiclesPage = lazy(() => import('@/pages/public/VehiclesPage'));
const VehicleDetailPage = lazy(() => import('@/pages/public/VehicleDetailPage'));
const ToursPage = lazy(() => import('@/pages/public/ToursPage'));
const TourDetailPage = lazy(() => import('@/pages/public/TourDetailPage'));
const GalleryPage = lazy(() => import('@/pages/public/GalleryPage'));
const SpotsPage = lazy(() => import('@/pages/public/SpotsPage'));
const LocalFoodsPage = lazy(() => import('@/pages/public/LocalFoodsPage'));
const DealsNewsPage = lazy(() => import('@/pages/public/DealsNewsPage'));
const AboutUsPage = lazy(() => import('@/pages/public/AboutUsPage'));
const NotFoundPage = lazy(() => import('@/pages/public/NotFoundPage'));
const LoginPage = lazy(() => import('@/pages/auth/LoginPage'));

const ClientDashboardPage = lazy(() => import('@/pages/client/ClientDashboardPage'));
const BookServicePage = lazy(() => import('@/pages/client/BookServicePage'));
const MyBookingsPage = lazy(() => import('@/pages/client/MyBookingsPage'));
const NotificationsPage = lazy(() => import('@/pages/client/NotificationsPage'));
const ProfilePage = lazy(() => import('@/pages/client/ProfilePage'));

const AdminDashboardPage = lazy(() => import('@/pages/admin/AdminDashboardPage'));
const AdminBookingsPage = lazy(() => import('@/pages/admin/AdminBookingsPage'));
const AdminWalkInBookingPage = lazy(() => import('@/pages/admin/AdminWalkInBookingPage'));
const AdminVehiclesPage = lazy(() => import('@/pages/admin/AdminVehiclesPage'));
const AdminToursPage = lazy(() => import('@/pages/admin/AdminToursPage'));
const AdminGalleryPage = lazy(() => import('@/pages/admin/AdminGalleryPage'));
const AdminContentPage = lazy(() => import('@/pages/admin/AdminContentPage'));
const AdminPromosNewsPage = lazy(() => import('@/pages/admin/AdminPromosNewsPage'));
const AdminFinancesPage = lazy(() => import('@/pages/admin/AdminFinancesPage'));
const AdminUsersPage = lazy(() => import('@/pages/admin/AdminUsersPage'));
const AdminSettingsPage = lazy(() => import('@/pages/admin/AdminSettingsPage'));

function PageFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-surface text-sm font-medium text-primary">
      Loading…
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SiteSettingsProvider>
        <NotificationProvider>
          <BookingDraftProvider>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />

                  <Route element={<PublicSectionGuard section="vehicles" title="Vehicles Paused" />}>
                    <Route path="/vehicles" element={<VehiclesPage />} />
                    <Route path="/vehicles/:slug" element={<VehicleDetailPage />} />
                  </Route>

                  <Route element={<PublicSectionGuard section="tours" title="Tours Paused" />}>
                    <Route path="/tours" element={<ToursPage />} />
                    <Route path="/tours/:slug" element={<TourDetailPage />} />
                  </Route>

                  <Route element={<PublicSectionGuard section="gallery" title="Gallery Paused" />}>
                    <Route path="/gallery" element={<GalleryPage />} />
                  </Route>

                  <Route element={<PublicSectionGuard section="spots" title="Spots Paused" />}>
                    <Route path="/spots" element={<SpotsPage />} />
                  </Route>

                  <Route element={<PublicSectionGuard section="foods" title="Local Foods Paused" />}>
                    <Route path="/foods" element={<LocalFoodsPage />} />
                  </Route>

                  <Route
                    element={
                      <PublicSectionGuard
                        section="deals"
                        alternateSection="news"
                        title="Deals & News Paused"
                      />
                    }
                  >
                    <Route path="/deals" element={<DealsNewsPage />} />
                  </Route>

                  <Route path="/about" element={<AboutUsPage />} />
                  <Route path="/location" element={<Navigate to="/about" replace />} />
                </Route>

                <Route path="/login" element={<LoginPage />} />

                {/* Client Portal */}
                <Route element={<ProtectedRoute />}>
                  <Route element={<PortalLayout mode="client" />}>
                    <Route path="/account" element={<ClientDashboardPage />} />
                    <Route path="/book" element={<BookServicePage />} />
                    <Route path="/my-bookings" element={<MyBookingsPage />} />
                    <Route path="/notifications" element={<NotificationsPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                  </Route>
                </Route>

                {/* Operations, Driver, Staff, Admin, Owner & Superadmin Portal */}
                <Route
                  element={
                    <ProtectedRoute
                      allowedRoles={['driver', 'staff', 'admin', 'owner', 'superadmin']}
                    />
                  }
                >
                  <Route element={<PortalLayout mode="admin" />}>
                    <Route path="/admin" element={<AdminDashboardPage />} />
                    <Route path="/admin/bookings" element={<AdminBookingsPage />} />

                    <Route
                      element={
                        <ProtectedRoute
                          allowedRoles={['staff', 'admin', 'owner', 'superadmin']}
                        />
                      }
                    >
                      <Route path="/admin/walk-in" element={<AdminWalkInBookingPage />} />
                      <Route path="/admin/gallery" element={<AdminGalleryPage />} />
                      <Route path="/admin/content" element={<AdminContentPage />} />
                      <Route path="/admin/promos-news" element={<AdminPromosNewsPage />} />
                    </Route>

                    <Route
                      element={
                        <ProtectedRoute allowedRoles={['admin', 'owner', 'superadmin']} />
                      }
                    >
                      <Route path="/admin/vehicles" element={<AdminVehiclesPage />} />
                      <Route path="/admin/tours" element={<AdminToursPage />} />
                      <Route path="/admin/finances" element={<AdminFinancesPage />} />
                    </Route>

                    <Route
                      element={<ProtectedRoute allowedRoles={['owner', 'superadmin']} />}
                    >
                      <Route path="/admin/users" element={<AdminUsersPage />} />
                    </Route>

                    <Route element={<ProtectedRoute allowedRoles={['superadmin']} />}>
                      <Route path="/admin/settings" element={<AdminSettingsPage />} />
                    </Route>
                  </Route>
                </Route>

                <Route element={<PublicLayout />}>
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </BookingDraftProvider>
        </NotificationProvider>
      </SiteSettingsProvider>
    </AuthProvider>
  );
}
