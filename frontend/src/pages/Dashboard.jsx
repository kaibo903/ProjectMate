import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Dashboard() {
    const navigate = useNavigate();
    const [projectDetails, setProjectDetails] = useState(null);
    const projectId = localStorage.getItem('selectedProjectId');
    const projectName = localStorage.getItem('selectedProjectName');

    useEffect(() => {
        if (!projectId) {
            navigate('/projects');
            return;
        }

        const fetchProjectDetails = async () => {
            try {
                const response = await api.get(`/projects/${projectId}`);
                setProjectDetails(response.data);
            } catch (err) {
                console.error('Failed to fetch project details', err);
            }
        };

        fetchProjectDetails();
    }, [projectId, navigate]);

    if (!projectDetails) return <div>載入中...</div>;

    const computeCompletionRate = () => {
        if (projectDetails.tasks.length === 0) return 0;
        const completed = projectDetails.tasks.filter(t => t.status === '完成').length;
        return Math.round((completed / projectDetails.tasks.length) * 100);
    };

    return (
        <div>
            <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary-color)' }}>{projectName} - 專案總覽</h2>

            <div className="data-grid">
                <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                    <h3 style={{ margin: 0, color: 'var(--text-muted)' }}>任務總數</h3>
                    <p style={{ fontSize: '3rem', fontWeight: 'bold', margin: '0.5rem 0', color: 'var(--text-main)' }}>
                        {projectDetails.tasks.length}
                    </p>
                </div>

                <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                    <h3 style={{ margin: 0, color: 'var(--text-muted)' }}>任務完成率</h3>
                    <p style={{ fontSize: '3rem', fontWeight: 'bold', margin: '0.5rem 0', color: 'var(--success-color)' }}>
                        {computeCompletionRate()}%
                    </p>
                </div>

                <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                    <h3 style={{ margin: 0, color: 'var(--text-muted)' }}>通報缺失數</h3>
                    <p style={{ fontSize: '3rem', fontWeight: 'bold', margin: '0.5rem 0', color: 'var(--danger-color)' }}>
                        {projectDetails.defects.length}
                    </p>
                </div>
            </div>
        </div>
    );
}
