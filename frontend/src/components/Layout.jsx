import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import '../index.css';

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const toggleSidebar = () => {
        setSidebarOpen(!sidebarOpen);
    };

    const closeSidebar = () => {
        setSidebarOpen(false);
    };

    const user = JSON.parse(localStorage.getItem('user') || '{}');

    return (
        <div className="app-layout">
            {/* Sidebar Overlay for Mobile */}
            {sidebarOpen && (
                <div
                    style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 40 }}
                    onClick={closeSidebar}
                />
            )}

            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div style={{ padding: '1.5rem', borderBottom: '1px solid var(--border-color)', fontWeight: 'bold', color: 'var(--primary-color)', fontSize: '1.25rem' }}>
                    ProjectMate
                </div>
                <nav style={{ padding: '1rem', display: 'flex', flexDirection: 'column' }}>
                    <NavLink
                        to="/dashboard"
                        onClick={closeSidebar}
                        className={({ isActive }) => isActive ? "active" : ""}
                    >
                        專案總覽
                    </NavLink>
                    <NavLink
                        to="/data"
                        onClick={closeSidebar}
                        className={({ isActive }) => isActive ? "active" : ""}
                    >
                        資料管理
                    </NavLink>
                    <NavLink
                        to="/tasks"
                        onClick={closeSidebar}
                        className={({ isActive }) => isActive ? "active" : ""}
                    >
                        現場任務
                    </NavLink>
                    <NavLink
                        to="/site"
                        onClick={closeSidebar}
                        className={({ isActive }) => isActive ? "active" : ""}
                    >
                        現場管理
                    </NavLink>
                    {user.role === 'manager' && (
                        <NavLink
                            to="/users"
                            onClick={closeSidebar}
                            className={({ isActive }) => isActive ? "active" : ""}
                        >
                            系統人員
                        </NavLink>
                    )}
                </nav>
            </aside>

            {/* Main Content */}
            <div className="main-content">
                <header className="top-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <button className="mobile-menu-btn" onClick={toggleSidebar} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', padding: '0.5rem' }}>
                            ☰
                        </button>
                        <h2 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-main)' }}>營建品質管理系統</h2>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }} className="hide-on-mobile">
                            {user.name} ({user.role})
                        </span>
                        <button onClick={handleLogout} style={{ minHeight: '36px', padding: '0 1rem', background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '4px', cursor: 'pointer', fontSize: '0.9rem' }}>
                            登出
                        </button>
                    </div>
                </header>

                <div className="page-container">
                    <Outlet />
                </div>
            </div>
        </div>
    );
}
