import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import DataManager from './pages/DataManager';
import TaskManager from './pages/TaskManager';
import SiteManagement from './pages/SiteManagement';
import UserManager from './pages/UserManager';
import Layout from './components/Layout';
import './App.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Standalone Project Selection Route */}
        <Route path="/projects" element={<Projects />} />

        {/* Protected Routes inside Layout (Requires a selected project) */}
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/data" element={<DataManager />} />
          <Route path="/tasks" element={<TaskManager />} />
          <Route path="/site" element={<SiteManagement />} />
          <Route path="/users" element={<UserManager />} />
          <Route path="/" element={<Navigate to="/projects" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
