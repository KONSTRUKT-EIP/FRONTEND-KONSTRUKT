import { Routes, Route, Navigate } from "react-router-dom";
import React, { lazy, Suspense } from 'react';
import ProtectedRoute from './Components/ProtectedRoute';

const Login = lazy(() => import('./Pages/Login/Login'));
const SignUp = lazy(() => import('./Pages/Signup/Signup'));
const Home = lazy(() => import('./Pages/HomePage/HomePage'));
const Orders = lazy(() => import('./Pages/Orders/Orders'));
const Weather = lazy(() => import('./Pages/Weather/Weather'));
const Worksites = lazy(() => import('./Pages/Worksites/Worksites'));
const Planning = lazy(() => import('./Pages/Planning/Planning'));
const Settings = lazy(() => import('./Pages/Settings/Settings'));
const Administration = lazy(() => import('./Pages/Administration/Administration'));
const DashboardArmature = lazy(() => import('./Pages/Dashbord/Dashbord'));
const TeamView = lazy(() => import('./Pages/Dashbord/TeamView'));
const JobsitList = lazy(() => import("./Pages/Dashbord/JobsitList"));
const JobsitHub = lazy(() => import("./Pages/Dashbord/Dashbordhub"));
const PlanReception = lazy(() => import('./Pages/Worksites/PlanReception'));
const Manpower = lazy(() => import('./Pages/Worksites/Manpower'));
const GrossWorkProgress = lazy(() => import('./Pages/Worksites/PlanningGrosOeuvre.tsx'));
const About = lazy(() => import('./Pages/About/About'));
const Pricing = lazy(() => import('./Pages/Pricing/Pricing'));
const AcceptInvitation = lazy(() => import('./Pages/Invitations/AcceptInvitation'));
const InvitationAdministration = lazy(() => import('./Pages/Invitations/InvitationAdministration'));
const UserAdministration = lazy(() => import('./Pages/Administration/UserAdministration'));

const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-100">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
      <p className="text-gray-600">Chargement...</p>
    </div>
  </div>
);

const App: React.FC = () => (
  <Suspense fallback={<LoadingFallback />}>
    <Routes>
      {/* Routes publiques */}
      <Route path="/" element={<Home />} />
      <Route path="/signin" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/about" element={<About />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/invite/:token" element={<AcceptInvitation />} />

      {/* Routes protégées */}
      <Route path="/dashboard" element={<ProtectedRoute><JobsitList /></ProtectedRoute>} />
      <Route path="/dashboard/:id" element={<ProtectedRoute><JobsitHub /></ProtectedRoute>} />
      <Route path="/dashboard/:id/reception-plans" element={<ProtectedRoute><PlanReception /></ProtectedRoute>} />
      <Route path="/dashboard/:id/main-d-oeuvre" element={<ProtectedRoute><Manpower /></ProtectedRoute>} />
      <Route path="/dashboard/:id/planning-gros-oeuvre" element={<ProtectedRoute><GrossWorkProgress /></ProtectedRoute>} />
      <Route path="/dashboard/:id/equipe" element={<ProtectedRoute><TeamView /></ProtectedRoute>} />
      <Route path="/dashboard/:id/:dbId" element={<ProtectedRoute><DashboardArmature /></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
      <Route path="/weather" element={<ProtectedRoute><Weather /></ProtectedRoute>} />
      <Route path="/worksites" element={<ProtectedRoute><Worksites /></ProtectedRoute>} />
      <Route path="/planning" element={<ProtectedRoute><Planning /></ProtectedRoute>} />
      <Route path="/administration" element={<ProtectedRoute><Administration /></ProtectedRoute>} />
      <Route path="/administration/users" element={<ProtectedRoute><UserAdministration /></ProtectedRoute>} />
      <Route path="/administration/invitations" element={<ProtectedRoute><InvitationAdministration /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
      <Route path="/settings/invitations" element={<Navigate to="/administration/invitations" replace />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
);

export default App;
