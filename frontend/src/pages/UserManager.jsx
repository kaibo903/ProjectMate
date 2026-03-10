import { useState, useEffect } from 'react';
import api from '../api';

export default function UserManager() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);

    const [formData, setFormData] = useState({
        email: '',
        name: '',
        password: '',
        role: 'engineer'
    });

    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

    const fetchUsers = async () => {
        try {
            const response = await api.get('/auth/users');
            setUsers(response.data);
        } catch (err) {
            console.error('Failed to fetch users', err);
            alert('無法載入人員資料。');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (currentUser.role === 'manager') {
            fetchUsers();
        } else {
            setLoading(false);
        }
    }, [currentUser.role]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/auth/users', formData);
            setShowModal(false);
            setFormData({ email: '', name: '', password: '', role: 'engineer' });
            fetchUsers();
        } catch (err) {
            console.error('Failed to create user', err);
            alert(err.response?.data?.detail || '新增人員失敗');
        }
    };

    if (currentUser.role !== 'manager') {
        return <div style={{ padding: '2rem' }}>此頁面僅限專案經理存取。</div>;
    }

    if (loading) return <div>載入中...</div>;

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                <h2 style={{ color: 'var(--primary-color)', margin: 0 }}>系統人員管理</h2>
                <button
                    onClick={() => setShowModal(true)}
                    style={{ padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                >
                    + 新增系統帳號
                </button>
            </div>

            <div className="card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                            <th style={{ padding: '0.75rem 1rem' }}>姓名</th>
                            <th style={{ padding: '0.75rem 1rem' }}>Email (帳號)</th>
                            <th style={{ padding: '0.75rem 1rem' }}>平台角色</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map(user => (
                            <tr key={user.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                <td style={{ padding: '0.4rem 1rem' }}>{user.name}</td>
                                <td style={{ padding: '0.4rem 1rem' }}>{user.email}</td>
                                <td style={{ padding: '0.4rem 1rem' }}>
                                    <span style={{
                                        padding: '0.2rem 0.5rem',
                                        borderRadius: '4px',
                                        fontSize: '0.85rem',
                                        background: user.role === 'manager' ? '#DBEAFE' : '#E5E7EB',
                                        color: user.role === 'manager' ? '#1D4ED8' : '#374151'
                                    }}>
                                        {user.role === 'manager' ? '專案經理' : '作業工程師'}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Modal */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '8px', width: '90%', maxWidth: '500px' }}>
                        <h3 style={{ marginTop: 0, marginBottom: '1.5rem' }}>新增系統帳號</h3>
                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>姓名</label>
                                <input type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} required style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '4px' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Email (登入帳號)</label>
                                <input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} required style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '4px' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>密碼</label>
                                <input type="password" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} required minLength="6" style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '4px' }} />
                            </div>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>平台角色</label>
                                <select value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} required style={{ width: '100%', padding: '0.75rem', border: '1px solid var(--border-color)', borderRadius: '4px' }}>
                                    <option value="engineer">作業工程師</option>
                                    <option value="manager">專案經理</option>
                                </select>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                                <button type="button" onClick={() => setShowModal(false)} style={{ padding: '0.75rem 1.5rem', background: '#E5E7EB', color: '#374151', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>取消</button>
                                <button type="submit" style={{ padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>確認新增</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
