import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Skeleton } from '../components/Skeleton';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';

const HomePage = lazy(() => import('../features/public/HomePage'));
const CoursesPage = lazy(() => import('../features/public/CoursesPage'));
const EnquiryPage = lazy(() => import('../features/public/EnquiryPage'));
const ContactPage = lazy(() => import('../features/public/ContactPage'));
const NotFoundPage = lazy(() => import('../features/public/NotFoundPage'));

const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const AccessDeniedPage = lazy(() => import('../features/auth/AccessDeniedPage'));
const StyleguidePage = lazy(() => import('../features/styleguide/StyleguidePage'));

const LearnerHomePage = lazy(() => import('../features/learner/LearnerHomePage'));
const LearnerBookPage = lazy(() => import('../features/learner/LearnerBookPage'));
const LearnerLessonsPage = lazy(() => import('../features/learner/LearnerLessonsPage'));
const LearnerProgressPage = lazy(() => import('../features/learner/LearnerProgressPage'));
const LearnerTestPage = lazy(() => import('../features/learner/LearnerTestPage'));
const LearnerBillsPage = lazy(() => import('../features/learner/LearnerBillsPage'));
const LearnerProfilePage = lazy(() => import('../features/learner/LearnerProfilePage'));

const ParentDashboardPage = lazy(() => import('../features/parent/ParentDashboardPage'));

const InstructorTodayPage = lazy(() => import('../features/instructor/InstructorTodayPage'));
const InstructorRatePage = lazy(() => import('../features/instructor/InstructorRatePage'));
const InstructorLearnersPage = lazy(() => import('../features/instructor/InstructorLearnersPage'));
const InstructorReportPage = lazy(() => import('../features/instructor/InstructorReportPage'));

const OfficeTodayPage = lazy(() => import('../features/office/OfficeTodayPage'));
const OfficeEnquiriesPage = lazy(() => import('../features/office/OfficeEnquiriesPage'));
const OfficeLearnersPage = lazy(() => import('../features/office/OfficeLearnersPage'));
const OfficeLearner360Page = lazy(() => import('../features/office/OfficeLearner360Page'));
const OfficeTimetablePage = lazy(() => import('../features/office/OfficeTimetablePage'));
const OfficeRescuePage = lazy(() => import('../features/office/OfficeRescuePage'));
const OfficeLicencePage = lazy(() => import('../features/office/OfficeLicencePage'));
const OfficeFleetPage = lazy(() => import('../features/office/OfficeFleetPage'));
const OfficeFinesPage = lazy(() => import('../features/office/OfficeFinesPage'));
const OfficePaymentsPage = lazy(() => import('../features/office/OfficePaymentsPage'));

const OwnerDashboardPage = lazy(() => import('../features/owner/OwnerDashboardPage'));
const OwnerSettingsPage = lazy(() => import('../features/owner/OwnerSettingsPage'));

function RouteFallback() {
  return (
    <div className="mx-auto max-w-[1280px] p-6">
      <Skeleton variant="card" count={4} />
    </div>
  );
}

export function AppRouter() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/enquiry" element={<EnquiryPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/access-denied" element={<AccessDeniedPage />} />
        <Route path="/styleguide" element={<StyleguidePage />} />

        <Route
          path="/learner"
          element={
            <ProtectedRoute allowedRoles={['learner']}>
              <LearnerHomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learner/book"
          element={
            <ProtectedRoute allowedRoles={['learner']}>
              <LearnerBookPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learner/lessons"
          element={
            <ProtectedRoute allowedRoles={['learner']}>
              <LearnerLessonsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learner/progress"
          element={
            <ProtectedRoute allowedRoles={['learner']}>
              <LearnerProgressPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learner/test"
          element={
            <ProtectedRoute allowedRoles={['learner']}>
              <LearnerTestPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learner/bills"
          element={
            <ProtectedRoute allowedRoles={['learner']}>
              <LearnerBillsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learner/profile"
          element={
            <ProtectedRoute allowedRoles={['learner']}>
              <LearnerProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/parent"
          element={
            <ProtectedRoute allowedRoles={['parent']}>
              <ParentDashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/instructor"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorTodayPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/lesson/:id"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorRatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/learners"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorLearnersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/learners/:id"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorLearnersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/instructor/report"
          element={
            <ProtectedRoute allowedRoles={['instructor']}>
              <InstructorReportPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/office"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeTodayPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/enquiries"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeEnquiriesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/learners"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeLearnersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/learners/:id"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeLearner360Page />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/timetable"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeTimetablePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/rescue"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeRescuePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/licence"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeLicencePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/fleet"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeFleetPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/fines"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficeFinesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/office/payments"
          element={
            <ProtectedRoute allowedRoles={['office', 'owner']}>
              <OfficePaymentsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/owner"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <OwnerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/owner/settings"
          element={
            <ProtectedRoute allowedRoles={['owner']}>
              <OwnerSettingsPage />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
