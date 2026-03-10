import { useEffect, useState } from 'react';
import api from '../api';

export default function DataManager() {
    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState('');
    const [activeTab, setActiveTab] = useState('wbs'); // wbs, workItems, contractors

    const [wbsItems, setWbsItems] = useState([]);
    const [workItems, setWorkItems] = useState([]);
    const [contractors, setContractors] = useState([]);
    const [objectTypes, setObjectTypes] = useState([]);
    const [buildingObjects, setBuildingObjects] = useState([]);
    const [members, setMembers] = useState([]);
    const [forms, setForms] = useState([]);
    const [allUsers, setAllUsers] = useState([]);

    // Modal States
    const [showModal, setShowModal] = useState(false);
    const [modalType, setModalType] = useState(''); // 'wbs', 'workItem', 'contractor', 'objectType', 'buildingObject', 'csvImport', 'member', 'form'
    const [formData, setFormData] = useState({ name: '', unit: '', contact_person: '', phone: '', floor: '', object_type_id: '', user_id: '', role_in_project: 'engineer', description: '' });
    const [selectedCsvFile, setSelectedCsvFile] = useState(null);
    const [editingItemId, setEditingItemId] = useState(null);
    const [loading, setLoading] = useState(false);

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const isManager = user.role === 'manager';

    const fetchProjects = async () => {
        try {
            const res = await api.get('/projects/');
            setProjects(res.data);
            if (res.data.length > 0 && !selectedProjectId) {
                setSelectedProjectId(res.data[0].id.toString());
            }
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        fetchProjects();
        if (isManager) {
            fetchUsers();
        }
        // eslint-disable-next-line
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/auth/users');
            setAllUsers(res.data);
        } catch (e) {
            console.error("Failed to fetch users", e);
        }
    };

    useEffect(() => {
        if (!selectedProjectId || projects.length === 0) return;
        const proj = projects.find(p => p.id.toString() === selectedProjectId);
        if (proj) {
            setWbsItems(proj.wbs_items || []);
            setWorkItems(proj.work_items || []);
            setContractors(proj.contractors || []);
            setObjectTypes(proj.object_types || []);
            setBuildingObjects(proj.building_objects || []);
            setMembers(proj.members || []);
            setForms(proj.forms || []);
        }
    }, [selectedProjectId, projects]);

    const handleCreateMockProj = async () => {
        try {
            const res = await api.post('/projects/', { name: '預設測試專案', description: '這是一筆預設建立用來測試的專案' });
            setProjects([...projects, res.data]);
            setSelectedProjectId(res.data.id.toString());
        } catch (e) {
            console.error(e);
            alert('新增失敗: ' + (e.response?.data?.detail || e.message));
        }
    };

    const openModal = (type, item = null) => {
        setModalType(type);
        setEditingItemId(item ? item.id : null);
        if (item) {
            setFormData({
                name: item.name || '',
                unit: item.unit || '',
                contact_person: item.contact_person || '',
                phone: item.phone || '',
                floor: item.floor || '',
                object_type_id: item.object_type_id || '',
                user_id: item.user_id || '',
                role_in_project: item.role_in_project || 'engineer',
                description: item.description || ''
            });
        } else {
            setFormData({ name: '', unit: '', contact_person: '', phone: '', floor: '', object_type_id: '', user_id: '', role_in_project: 'engineer', description: '' });
        }
        setShowModal(true);
    };

    const handleModalChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedProjectId) return;
        setLoading(true);
        let endpoint = '';
        let payload = {};

        if (modalType === 'wbs') {
            endpoint = `/projects/${selectedProjectId}/wbs_items`;
            payload = { name: formData.name };
        } else if (modalType === 'workItem') {
            endpoint = `/projects/${selectedProjectId}/work_items`;
            payload = { name: formData.name, unit: formData.unit || '' };
        } else if (modalType === 'contractor') {
            endpoint = `/projects/${selectedProjectId}/contractors`;
            payload = { name: formData.name, contact_person: formData.contact_person || '', phone: formData.phone || '' };
        } else if (modalType === 'objectType') {
            endpoint = `/projects/${selectedProjectId}/object_types`;
            payload = { name: formData.name };
        } else if (modalType === 'buildingObject') {
            endpoint = `/projects/${selectedProjectId}/building_objects`;
            payload = {
                name: formData.name,
                floor: formData.floor || '',
                object_type_id: parseInt(formData.object_type_id, 10)
            };
        } else if (modalType === 'member') {
            endpoint = `/projects/${selectedProjectId}/members`;
            payload = {
                user_id: parseInt(formData.user_id, 10),
                role_in_project: formData.role_in_project
            };
        } else if (modalType === 'form') {
            endpoint = `/projects/${selectedProjectId}/forms`;
            payload = {
                name: formData.name,
                description: formData.description || '',
                items: [] // Simplified for now
            };
        }

        try {
            if (modalType === 'csvImport') {
                if (!selectedCsvFile) {
                    alert('請選擇 CSV 檔案');
                    return setLoading(false);
                }
                const csvFormData = new FormData();
                csvFormData.append('file', selectedCsvFile);
                await api.post(`/projects/${selectedProjectId}/building_objects/batch_import`, csvFormData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            } else {
                if (editingItemId) {
                    await api.put(`${endpoint}/${editingItemId}`, payload);
                } else {
                    await api.post(endpoint, payload);
                }
            }
            setShowModal(false);
            setSelectedCsvFile(null);
            fetchProjects(); // Refresh the lists
        } catch (e) {
            console.error(e);
            alert('新增失敗: ' + (e.response?.data?.detail || e.message));
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (type, id) => {
        if (!window.confirm('確定要刪除此筆資料嗎？資料刪除後無法復原。')) return;
        setLoading(true);
        let endpoint = '';
        if (type === 'wbs') endpoint = `/projects/${selectedProjectId}/wbs_items/${id}`;
        else if (type === 'workItem') endpoint = `/projects/${selectedProjectId}/work_items/${id}`;
        else if (type === 'contractor') endpoint = `/projects/${selectedProjectId}/contractors/${id}`;
        else if (type === 'objectType') endpoint = `/projects/${selectedProjectId}/object_types/${id}`;
        else if (type === 'buildingObject') endpoint = `/projects/${selectedProjectId}/building_objects/${id}`;
        else if (type === 'member') endpoint = `/projects/${selectedProjectId}/members/${id}`;
        else if (type === 'form') endpoint = `/projects/${selectedProjectId}/forms/${id}`;

        try {
            await api.delete(endpoint);
            fetchProjects();
        } catch (e) {
            console.error(e);
            alert('刪除失敗: ' + (e.response?.data?.detail || e.message));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h2 style={{ color: 'var(--primary-color)', margin: '0 0 1.5rem 0' }}>資料管理</h2>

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
                    <div style={{ flex: 1, color: 'var(--text-muted)' }}>
                        尚未有任何專案。
                        {isManager && (
                            <button onClick={handleCreateMockProj} style={{ marginLeft: '1rem', padding: '0.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>快速建立範例專案</button>
                        )}
                    </div>
                )}
            </div>

            {projects.length > 0 && selectedProjectId && (
                <>
                    {/* Tabs */}
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', overflowX: 'auto' }}>
                        {[
                            { id: 'wbs', label: '作業資料 (WBS)' },
                            { id: 'workItems', label: '工項資料' },
                            { id: 'contractors', label: '廠商資料' },
                            { id: 'objectTypes', label: '物件類型' },
                            { id: 'buildingObjects', label: '物件資料' },
                            { id: 'members', label: '內部人員' },
                            { id: 'forms', label: '專案表單庫' }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                style={{
                                    background: 'none',
                                    border: 'none',
                                    borderBottom: activeTab === tab.id ? '2px solid var(--primary-color)' : '2px solid transparent',
                                    color: activeTab === tab.id ? 'var(--primary-color)' : 'var(--text-muted)',
                                    padding: '0.75rem 1rem',
                                    fontWeight: activeTab === tab.id ? '700' : '400',
                                    cursor: 'pointer',
                                    whiteSpace: 'nowrap'
                                }}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content */}
                    <div className="card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
                        {activeTab === 'wbs' && (
                            <div>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>作業資料清單</h3>
                                {wbsItems.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暫無資料</p> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                                                <th style={{ padding: '0.75rem 1rem' }}>名稱</th>
                                                {isManager && <th style={{ padding: '0.75rem 1rem', width: '120px' }}>操作</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {wbsItems.map(item => (
                                                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.name}</td>
                                                    {isManager && (
                                                        <td style={{ padding: '0.4rem 1rem', whiteSpace: 'nowrap' }}>
                                                            <button onClick={() => openModal('wbs', item)} style={{ color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', marginRight: '0.5rem', padding: 0 }}>✏️ 編輯</button>
                                                            <button onClick={() => handleDelete('wbs', item.id)} style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>🗑 刪除</button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                                {isManager && (
                                    <button onClick={() => openModal('wbs')} style={{ marginTop: '1.5rem', padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                        + 新增作業資料
                                    </button>
                                )}
                            </div>
                        )}

                        {activeTab === 'workItems' && (
                            <div>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>工項清單</h3>
                                {workItems.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暫無資料</p> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                                                <th style={{ padding: '0.75rem 1rem' }}>名稱</th>
                                                <th style={{ padding: '0.75rem 1rem' }}>單位</th>
                                                {isManager && <th style={{ padding: '0.75rem 1rem', width: '120px' }}>操作</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {workItems.map(item => (
                                                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.name}</td>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.unit || '-'}</td>
                                                    {isManager && (
                                                        <td style={{ padding: '0.4rem 1rem', whiteSpace: 'nowrap' }}>
                                                            <button onClick={() => openModal('workItem', item)} style={{ color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', marginRight: '0.5rem', padding: 0 }}>✏️ 編輯</button>
                                                            <button onClick={() => handleDelete('workItem', item.id)} style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>🗑 刪除</button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                                {isManager && (
                                    <button onClick={() => openModal('workItem')} style={{ marginTop: '1.5rem', padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                        + 新增工項
                                    </button>
                                )}
                            </div>
                        )}

                        {activeTab === 'contractors' && (
                            <div>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>廠商清單</h3>
                                {contractors.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暫無資料</p> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                                                <th style={{ padding: '0.75rem 1rem' }}>廠商名稱</th>
                                                <th style={{ padding: '0.75rem 1rem' }}>聯絡人</th>
                                                <th style={{ padding: '0.75rem 1rem' }}>電話</th>
                                                {isManager && <th style={{ padding: '0.75rem 1rem', width: '120px' }}>操作</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {contractors.map(item => (
                                                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.name}</td>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.contact_person || '-'}</td>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.phone || '-'}</td>
                                                    {isManager && (
                                                        <td style={{ padding: '0.4rem 1rem', whiteSpace: 'nowrap' }}>
                                                            <button onClick={() => openModal('contractor', item)} style={{ color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', marginRight: '0.5rem', padding: 0 }}>✏️ 編輯</button>
                                                            <button onClick={() => handleDelete('contractor', item.id)} style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>🗑 刪除</button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                                {isManager && (
                                    <button onClick={() => openModal('contractor')} style={{ marginTop: '1.5rem', padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                        + 新增廠商
                                    </button>
                                )}
                            </div>
                        )}

                        {activeTab === 'objectTypes' && (
                            <div>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>物件類型清單</h3>
                                {objectTypes.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暫無資料</p> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                                                <th style={{ padding: '0.75rem 1rem' }}>類型名稱</th>
                                                {isManager && <th style={{ padding: '0.75rem 1rem', width: '120px' }}>操作</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {objectTypes.map(item => (
                                                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.name}</td>
                                                    {isManager && (
                                                        <td style={{ padding: '0.4rem 1rem', whiteSpace: 'nowrap' }}>
                                                            <button onClick={() => openModal('objectType', item)} style={{ color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', marginRight: '0.5rem', padding: 0 }}>✏️ 編輯</button>
                                                            <button onClick={() => handleDelete('objectType', item.id)} style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>🗑 刪除</button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                                {isManager && (
                                    <button onClick={() => openModal('objectType')} style={{ marginTop: '1.5rem', padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                        + 新增類型 (如：柱, 樑, 牆...)
                                    </button>
                                )}
                            </div>
                        )}

                        {activeTab === 'buildingObjects' && (
                            <div>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>物件資料清單</h3>
                                {buildingObjects.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暫無資料</p> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                                                <th style={{ padding: '0.75rem 1rem' }}>物件名稱</th>
                                                <th style={{ padding: '0.75rem 1rem' }}>樓層</th>
                                                <th style={{ padding: '0.75rem 1rem' }}>物件類型</th>
                                                {isManager && <th style={{ padding: '0.75rem 1rem', width: '120px' }}>操作</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {buildingObjects.map(item => {
                                                const typeName = objectTypes.find(t => t.id === item.object_type_id)?.name || '未知類型';
                                                return (
                                                    <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                        <td style={{ padding: '0.4rem 1rem' }}>{item.name}</td>
                                                        <td style={{ padding: '0.4rem 1rem' }}>{item.floor || '-'}</td>
                                                        <td style={{ padding: '0.4rem 1rem' }}>{typeName}</td>
                                                        {isManager && (
                                                            <td style={{ padding: '0.4rem 1rem', whiteSpace: 'nowrap' }}>
                                                                <button onClick={() => openModal('buildingObject', item)} style={{ color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', marginRight: '0.5rem', padding: 0 }}>✏️ 編輯</button>
                                                                <button onClick={() => handleDelete('buildingObject', item.id)} style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>🗑 刪除</button>
                                                            </td>
                                                        )}
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                )}
                                {isManager && (
                                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem', flexWrap: 'wrap' }}>
                                        <button onClick={() => {
                                            if (objectTypes.length === 0) {
                                                alert("請先建立「物件類型」才能新增物件！");
                                                return;
                                            }
                                            openModal('buildingObject');
                                        }} style={{ padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                            + 新增單一物件
                                        </button>
                                        <button onClick={() => {
                                            if (objectTypes.length === 0) {
                                                alert("請先建立「物件類型」！");
                                                return;
                                            }
                                            openModal('csvImport');
                                        }} style={{ padding: '0.75rem 1.5rem', background: '#10B981', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                            📤 批次匯入 (CSV)
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === 'members' && (
                            <div>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>內部人員清單 (專案成員)</h3>
                                {members.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暫無資料</p> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                                                <th style={{ padding: '0.75rem 1rem' }}>使用者名稱</th>
                                                <th style={{ padding: '0.75rem 1rem' }}>Email</th>
                                                <th style={{ padding: '0.75rem 1rem' }}>專案內角色</th>
                                                {isManager && <th style={{ padding: '0.75rem 1rem', width: '120px' }}>操作</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {members.map(item => (
                                                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.user?.name || `ID: ${item.user_id}`}</td>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.user?.email || '-'}</td>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.role_in_project}</td>
                                                    {isManager && (
                                                        <td style={{ padding: '0.4rem 1rem', whiteSpace: 'nowrap' }}>
                                                            <button onClick={() => openModal('member', item)} style={{ color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', marginRight: '0.5rem', padding: 0 }}>✏️ 編輯</button>
                                                            <button onClick={() => handleDelete('member', item.id)} style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>🗑 刪除</button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                                {isManager && (
                                    <button onClick={() => openModal('member')} style={{ marginTop: '1.5rem', padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                        + 新增內部人員
                                    </button>
                                )}
                            </div>
                        )}

                        {activeTab === 'forms' && (
                            <div>
                                <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>專案表單庫 (查驗基準)</h3>
                                {forms.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暫無表單</p> : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ background: '#F9FAFB', borderBottom: '2px solid var(--border-color)' }}>
                                                <th style={{ padding: '0.75rem 1rem' }}>表單名稱</th>
                                                <th style={{ padding: '0.75rem 1rem' }}>描述</th>
                                                {isManager && <th style={{ padding: '0.75rem 1rem', width: '120px' }}>操作</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {forms.map(item => (
                                                <tr key={item.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.name}</td>
                                                    <td style={{ padding: '0.4rem 1rem' }}>{item.description || '-'}</td>
                                                    {isManager && (
                                                        <td style={{ padding: '0.4rem 1rem', whiteSpace: 'nowrap' }}>
                                                            <button onClick={() => openModal('form', item)} style={{ color: '#3B82F6', background: 'none', border: 'none', cursor: 'pointer', marginRight: '0.5rem', padding: 0 }}>✏️ 編輯</button>
                                                            <button onClick={() => handleDelete('form', item.id)} style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>🗑 刪除</button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                                {isManager && (
                                    <button onClick={() => openModal('form')} style={{ marginTop: '1.5rem', padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                                        + 新增屬性表單
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Modal for Creating Items */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem' }}>
                    <div style={{ background: 'white', borderRadius: '8px', padding: '2rem', width: '100%', maxWidth: '400px' }}>
                        <h3 style={{ margin: '0 0 1.5rem 0' }}>
                            {editingItemId ? '編輯' : '新增'}
                            {modalType === 'wbs' ? '作業資料' :
                                modalType === 'workItem' ? '工項' :
                                    modalType === 'contractor' ? '廠商' :
                                        modalType === 'objectType' ? '物件類型' :
                                            modalType === 'csvImport' ? '批次匯入物件 (CSV)' :
                                                modalType === 'member' ? '內部人員' :
                                                    modalType === 'form' ? '表單' : '物件'}
                        </h3>

                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                            {['wbs', 'workItem', 'contractor', 'objectType', 'buildingObject', 'form'].includes(modalType) && (
                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}> {modalType === 'form' ? '表單名稱' : '名稱'} (必填)</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleModalChange}
                                        required
                                        style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                    />
                                </div>
                            )}

                            {modalType === 'csvImport' && (
                                <div>
                                    <div style={{ padding: '1rem', background: '#F3F4F6', borderRadius: '6px', marginBottom: '1rem', fontSize: '0.9rem' }}>
                                        <strong>格式說明：</strong><br />
                                        請上傳包含 `object_type_id`, `name`, `floor` (選填) 的 CSV 檔案。<br />
                                        請確保 ID 對應到正確的物件類型。
                                    </div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>選擇 CSV 檔案</label>
                                    <input
                                        type="file"
                                        accept=".csv"
                                        onChange={(e) => setSelectedCsvFile(e.target.files[0])}
                                        required
                                        style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                    />
                                </div>
                            )}

                            {modalType === 'workItem' && (
                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>單位</label>
                                    <input
                                        type="text"
                                        name="unit"
                                        value={formData.unit}
                                        onChange={handleModalChange}
                                        style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                    />
                                </div>
                            )}

                            {modalType === 'contractor' && (
                                <>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>聯絡人</label>
                                        <input
                                            type="text"
                                            name="contact_person"
                                            value={formData.contact_person}
                                            onChange={handleModalChange}
                                            style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>電話</label>
                                        <input
                                            type="text"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleModalChange}
                                            style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                        />
                                    </div>
                                </>
                            )}

                            {modalType === 'buildingObject' && (
                                <>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>樓層</label>
                                        <input
                                            type="text"
                                            name="floor"
                                            value={formData.floor}
                                            onChange={handleModalChange}
                                            placeholder="例如: 1F, B1..."
                                            style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>選擇物件類型 (必選)</label>
                                        <select
                                            name="object_type_id"
                                            value={formData.object_type_id}
                                            onChange={handleModalChange}
                                            required
                                            style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                        >
                                            <option value="" disabled>請選擇對應的類型</option>
                                            {objectTypes.map(t => (
                                                <option key={t.id} value={t.id}>{t.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                </>
                            )}

                            {modalType === 'form' && (
                                <div>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>表單描述 (選填)</label>
                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleModalChange}
                                        rows={3}
                                        style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                    />
                                </div>
                            )}

                            {modalType === 'member' && (
                                <>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>選擇使用者 (必選)</label>
                                        <select
                                            name="user_id"
                                            value={formData.user_id}
                                            onChange={handleModalChange}
                                            required
                                            style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                        >
                                            <option value="" disabled>請選擇要加入的成員</option>
                                            {allUsers.map(u => (
                                                <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>專案角色設定</label>
                                        <select
                                            name="role_in_project"
                                            value={formData.role_in_project}
                                            onChange={handleModalChange}
                                            required
                                            style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                        >
                                            <option value="engineer">作業工程師</option>
                                            <option value="manager">副專案經理</option>
                                            <option value="qa">品管人員</option>
                                            <option value="safety">職安人員</option>
                                        </select>
                                    </div>
                                </>
                            )}

                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    style={{ flex: 1, padding: '0.75rem', background: '#E5E7EB', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                                >
                                    取消
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    style={{ flex: 1, padding: '0.75rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                                >
                                    {loading ? '儲存中...' : '確認新增'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
