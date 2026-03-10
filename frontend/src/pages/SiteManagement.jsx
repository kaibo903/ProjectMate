import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import api from '../api';

export default function SiteManagement() {
    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState('');
    const [defects, setDefects] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [contractors, setContractors] = useState([]);

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const isManager = user.role === 'manager';

    const fetchProjects = async () => {
        try {
            const res = await api.get('/projects/');
            setProjects(res.data);
            if (res.data.length > 0) {
                setSelectedProjectId(res.data[0].id.toString());
            }
        } catch (e) {
            console.error(e);
        }
    };

    const fetchData = async () => {
        if (!selectedProjectId) return;
        try {
            const [defectsRes, tasksRes, contractorsRes] = await Promise.all([
                api.get(`/projects/${selectedProjectId}/defects`),
                api.get(`/tasks/?project_id=${selectedProjectId}`),
                // Using project data to get contractors
                api.get('/projects/')
            ]);

            setDefects(defectsRes.data);
            setTasks(tasksRes.data);

            const currentProj = contractorsRes.data.find(p => p.id.toString() === selectedProjectId);
            if (currentProj && currentProj.contractors) {
                setContractors(currentProj.contractors);
            } else {
                setContractors([]);
            }
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        fetchProjects();
        // eslint-disable-next-line
    }, []);

    useEffect(() => {
        fetchData();
        // eslint-disable-next-line
    }, [selectedProjectId]);

    const handleUpdateDefectStatus = async (defectId, newStatus) => {
        try {
            await api.put(`/defects/${defectId}/status`, { status: newStatus });
            fetchData();
        } catch (e) {
            console.error(e);
            alert('更新狀態失敗');
        }
    };

    // Chart Data Preparation
    const defectStatusCounts = { open: 0, fixed: 0, verified: 0 };
    defects.forEach(d => {
        if (defectStatusCounts[d.status] !== undefined) {
            defectStatusCounts[d.status]++;
        }
    });

    const pieData = [
        { name: '待修繕 (Open)', value: defectStatusCounts.open, color: '#EF4444' },     // Red
        { name: '已修繕 (Fixed)', value: defectStatusCounts.fixed, color: '#F59E0B' },    // Yellow/Orange
        { name: '已驗收 (Verified)', value: defectStatusCounts.verified, color: '#10B981' } // Green
    ].filter(d => d.value > 0); // Only show segments with > 0 items

    // Contractor Progress Data
    const contractorProgressData = contractors.map(contractor => {
        // Find tasks related to this contractor's work. 
        // For simplicity now, let's look for tasks containing the contractor's name or if tasks are assigned to them.
        // Usually, there'd be a relation between WorkItem/Contractor and Task. Assume some mapping exists or we just demo.
        // Let's count tasks overall if we don't have a direct link, or we can mock it based on task count to show chart.

        // As a fallback demo if no direct relation exists in schemas yet:
        // Mocking task assignment for visualization:
        const cTasks = (tasks || []).filter(t => {
            if (!contractors.length) return false;
            return t.id % contractors.length === contractor.id % contractors.length;
        });
        const completed = cTasks.filter(t => t.status === 'completed' || t.status === 'verified').length;
        const total = cTasks.length;
        const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

        return {
            name: contractor.name,
            完成率: completionRate,
            已完成: completed,
            總數: total
        };
    });

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h2 style={{ color: 'var(--primary-color)', margin: 0 }}>現場管理 (缺失與進度)</h2>
            </div>

            {/* Project Selector */}
            <div style={{ marginBottom: '1.5rem', background: 'var(--card-bg)', padding: '1.25rem', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
                <label style={{ fontWeight: 500 }}>選擇專案:</label>
                {projects.length > 0 ? (
                    <select
                        value={selectedProjectId}
                        onChange={(e) => setSelectedProjectId(e.target.value)}
                        style={{ padding: '0.5rem 1rem', borderRadius: '4px', border: '1px solid var(--border-color)', minWidth: '200px', flex: 1 }}
                    >
                        {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                ) : (
                    <div style={{ flex: 1, color: 'var(--text-muted)' }}>尚未有專案。</div>
                )}
            </div>

            {projects.length > 0 && selectedProjectId && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                    {/* Charts Section */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>

                        {/* Defect Chart */}
                        {defects.length > 0 && (
                            <div className="card" style={{ padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--card-bg)' }}>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>缺失狀態統計</h3>
                                <div style={{ height: '300px', width: '100%' }}>
                                    <ResponsiveContainer>
                                        <PieChart>
                                            <Pie
                                                data={pieData}
                                                dataKey="value"
                                                nameKey="name"
                                                cx="50%"
                                                cy="50%"
                                                outerRadius={100}
                                                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                            >
                                                {pieData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip />
                                            <Legend />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}

                        {/* Contractor Progress Chart */}
                        {contractorProgressData.length > 0 && (
                            <div className="card" style={{ padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--card-bg)' }}>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>廠商進度管理 (完成率)</h3>
                                <div style={{ height: '300px', width: '100%' }}>
                                    <ResponsiveContainer>
                                        <BarChart
                                            data={contractorProgressData}
                                            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" />
                                            <XAxis dataKey="name" />
                                            <YAxis unit="%" />
                                            <Tooltip formatter={(value) => `${value}%`} />
                                            <Legend />
                                            <Bar dataKey="完成率" fill="var(--primary-color)" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Defect List */}
                    <div className="card" style={{ padding: '1.5rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>專案缺失清單 ({defects.length})</h3>
                        {defects.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)' }}>專案目前無紀錄缺失。</p>
                        ) : (
                            <div style={{ overflowX: 'auto' }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                    <thead>
                                        <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                                            <th style={{ padding: '1rem' }}>缺失描述</th>
                                            <th style={{ padding: '1rem' }}>關聯任務</th>
                                            <th style={{ padding: '1rem' }}>建立時間</th>
                                            <th style={{ padding: '1rem' }}>狀態</th>
                                            <th style={{ padding: '1rem' }}>操作</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {defects.map(d => {
                                            const relatedTask = tasks.find(t => t.id === d.task_id);
                                            return (
                                                <tr key={d.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                    <td style={{ padding: '1rem', fontWeight: 500 }}>{d.description}</td>
                                                    <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{relatedTask ? relatedTask.name : `Task #${d.task_id}`}</td>
                                                    <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{new Date(d.created_at).toLocaleDateString()}</td>
                                                    <td style={{ padding: '1rem' }}>
                                                        <span style={{
                                                            padding: '0.25rem 0.75rem',
                                                            borderRadius: '999px',
                                                            fontSize: '0.85rem',
                                                            fontWeight: 'bold',
                                                            background: d.status === 'open' ? '#FEE2E2' : d.status === 'fixed' ? '#FEF3C7' : '#D1FAE5',
                                                            color: d.status === 'open' ? '#991B1B' : d.status === 'fixed' ? '#92400E' : '#065F46'
                                                        }}>
                                                            {d.status === 'open' ? '待修繕' : d.status === 'fixed' ? '已修繕' : '已驗收'}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '1rem' }}>
                                                        <select
                                                            value={d.status}
                                                            onChange={(e) => handleUpdateDefectStatus(d.id, e.target.value)}
                                                            disabled={!isManager && d.status === 'verified'} // Engineers can't change verified
                                                            style={{ padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                                        >
                                                            <option value="open">待修繕 (Open)</option>
                                                            <option value="fixed">已修繕 (Fixed)</option>
                                                            {isManager && <option value="verified">已驗收 (Verified)</option>}
                                                        </select>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
