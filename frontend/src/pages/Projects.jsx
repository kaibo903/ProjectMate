import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Projects() {
    const navigate = useNavigate();
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    const handleLogout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    const handleSelectProject = (project) => {
        localStorage.setItem('selectedProjectId', project.id);
        localStorage.setItem('selectedProjectName', project.name);
        navigate('/dashboard');
    };

    useEffect(() => {
        const fetchProjects = async () => {
            try {
                const response = await api.get('/projects/');
                setProjects(response.data);
            } catch (err) {
                console.error('Failed to fetch projects', err);
                if (err.response?.status === 401) {
                    localStorage.removeItem('access_token');
                    navigate('/login');
                }
            } finally {
                setLoading(false);
            }
        };
        fetchProjects();
    }, [navigate]);

    if (loading) return <div>載入專案中...</div>;

    return (
        <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                <div>
                    <h1 style={{ margin: 0, color: 'var(--primary-color)' }}>ProjectMate</h1>
                    <p style={{ margin: 0, color: 'var(--text-muted)' }}>請選擇要進入的專案</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                        {user.name} ({user.role})
                    </span>
                    <button onClick={handleLogout} style={{ minHeight: '36px', padding: '0 1rem', background: '#F3F4F6', border: '1px solid #E5E7EB', borderRadius: '4px', cursor: 'pointer', fontSize: '0.9rem' }}>
                        登出
                    </button>
                </div>
            </header>

            {projects.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                    目前尚無專案資料。
                </div>
            ) : (
                <div className="data-grid">
                    {projects.map(project => (
                        <div key={project.id} className="card">
                            <h3 style={{ marginTop: 0, color: 'var(--text-main)' }}>{project.name}</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', minHeight: '40px' }}>
                                {project.description || '無描述'}
                            </p>
                            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                                <button
                                    onClick={() => handleSelectProject(project)}
                                    style={{
                                        background: 'var(--primary-color)',
                                        color: 'white',
                                        border: 'none',
                                        padding: '0.5rem 1rem',
                                        borderRadius: '4px',
                                        cursor: 'pointer'
                                    }}>
                                    進入專案
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
