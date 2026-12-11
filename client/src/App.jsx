import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AdminLayout from './components/layout/AdminLayout';
import Merchants from './pages/Merchants';
import Customers from './pages/Customers';
import Orders from './pages/Orders';
import Reports from './pages/Reports';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import ProtectedRoute from './routes/ProtectedRoute';

import './App.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login Page */}
        <Route path="/login" element={<Login />} />
        {/* Protected routes  */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/merchants" element={<Merchants />} />
            <Route path="/customers" element={<Customers />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
        </Route>
        {/* Default Route */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Unknown Routes */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

// import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// import AdminLayout from './components/layout/AdminLayout';

// import ProtectedRoute from './routes/ProtectedRoute';

// // Pages
// import Login from './pages/Login';
// import Dashboard from './pages/Dashboard';
// import Merchants from './pages/Merchants';
// import Customers from './pages/Customers';
// import Orders from './pages/Orders';
// import Reports from './pages/Reports';

// function App() {
//   return (
//     <BrowserRouter>
//       <Routes>
//         <Route path="/login" element={<Login />} />

//         <Route element={<ProtectedRoute />}>
//           <Route element={<AdminLayout />}>
//             <Route path="/dashboard" element={<Dashboard />} />
//             <Route path="/merchants" element={<Merchants />} />
//             <Route path="/customers" element={<Customers />} />
//             <Route path="/orders" element={<Orders />} />
//             <Route path="/reports" element={<Reports />} />
//           </Route>
//         </Route>
//         <Route path="/" element={<Navigate to="/dashboard" replace />} />
//         <Route path="*" element={<Navigate to="/dashboard" replace />} />
//       </Routes>
//     </BrowserRouter>
//   );
// }

// export default App;
