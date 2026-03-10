import { useEffect, useState, useRef } from 'react';
import api from '../api';

export default function TaskManager() {
    const [projects, setProjects] = useState([]);
    const [selectedProjectId, setSelectedProjectId] = useState('');
    const [tasks, setTasks] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(false);

    // Form State
    const [newTaskName, setNewTaskName] = useState('');
    const [newLocation, setNewLocation] = useState(''); // Legacy backup
    const [selectedBuildingObjectId, setSelectedBuildingObjectId] = useState('');
    const [buildingObjects, setBuildingObjects] = useState([]);
    const [selectedFile, setSelectedFile] = useState(null);
    const [isDraft, setIsDraft] = useState(false);
    const fileInputRef = useRef(null);

    // Search
    const [searchTerm, setSearchTerm] = useState('');

    // RBAC
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const isManager = user.role === 'manager';

    useEffect(() => {
        api.get('/projects/').then(res => {
            setProjects(res.data);
            if (res.data.length > 0) {
                setSelectedProjectId(res.data[0].id.toString());
            }
        }).catch(console.error);
    }, []);

    useEffect(() => {
        if (!selectedProjectId) return;
        fetchTasks();
    }, [selectedProjectId]);

    const fetchTasks = async () => {
        try {
            const res = await api.get(`/tasks/?project_id=${selectedProjectId}`);
            setTasks(res.data);

            // Fetch building objects for the dropdown
            const projRes = await api.get('/projects/');
            const currentProj = projRes.data.find(p => p.id.toString() === selectedProjectId);
            if (currentProj) {
                setBuildingObjects(currentProj.building_objects || []);
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleUpdateTask = async (taskId, updates) => {
        try {
            await api.put(`/tasks/${taskId}/status`, updates);
            fetchTasks();
        } catch (e) {
            console.error(e);
            alert('更新失敗');
        }
    };

    const handleSubmitTask = async (e) => {
        e.preventDefault();
        if (!newTaskName || !selectedProjectId) return;
        setLoading(true);
        try {
            // 1. 建立 Task
            const payload = {
                name: newTaskName,
                project_id: parseInt(selectedProjectId),
                status: 'pending'
            };

            // Use legacy field if custom inputted, otherwise use building_object_id
            if (selectedBuildingObjectId) {
                payload.building_object_id = parseInt(selectedBuildingObjectId);
            } else {
                payload.object_location = newLocation;
            }

            payload.is_draft = isDraft;

            const taskRes = await api.post('/tasks/', payload);
            const createdTask = taskRes.data;

            // 2. 如果有選擇檔案，則呼叫上傳端點
            if (selectedFile) {
                const formData = new FormData();
                formData.append('file', selectedFile);
                await api.post(`/tasks/${createdTask.id}/upload`, formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
            }

            setShowModal(false);
            setNewTaskName('');
            setNewLocation('');
            setSelectedBuildingObjectId('');
            setSelectedFile(null);
            setIsDraft(false);
            fetchTasks();
        } catch (e) {
            console.error(e);
            alert('任務建立失敗');
        } finally {
            setLoading(false);
        }
    };

    const renderTaskCol = (statusFilter, title, bgColor) => {
        const filteredTasks = tasks.filter(t => {
            if (t.status !== statusFilter) return false;
            if (searchTerm) {
                const term = searchTerm.toLowerCase();
                const nameMatch = t.name.toLowerCase().includes(term);
                const locMatch = (t.object_location || '').toLowerCase().includes(term);
                return nameMatch || locMatch;
            }
            return true;
        });

        return (
            <div style={{ flex: '1', minWidth: '300px', background: 'var(--card-bg)', borderRadius: '8px', padding: '1rem', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <h3 style={{ margin: 0, paddingBottom: '0.5rem', borderBottom: `3px solid ${bgColor}` }}>{title} ({filteredTasks.length})</h3>
                {filteredTasks.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>無任務</p>
                ) : (
                    filteredTasks.map(t => (
                        <div key={t.id} style={{ padding: '1rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: t.is_draft ? '#FEF3C7' : '#FAFAFA' }}>
                            <div style={{ fontWeight: 'bold', marginBottom: '0.25rem' }}>
                                {t.is_draft && <span style={{ color: '#D97706', fontSize: '0.8rem', marginRight: '0.5rem', border: '1px solid currentColor', padding: '0.1rem 0.3rem', borderRadius: '4px' }}>草稿</span>}
                                {t.name}
                            </div>
                            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                                位置: {t.building_object_id
                                    ? buildingObjects.find(bo => bo.id === t.building_object_id)?.name || `物件 ID: ${t.building_object_id}`
                                    : (t.object_location || '無')}
                            </div>

                            {t.attachments && t.attachments.length > 0 && (
                                <div style={{ marginBottom: '0.5rem', fontSize: '0.8rem' }}>
                                    📸 附件 ({t.attachments.length})
                                    <img
                                        src={`http://localhost:8000${t.attachments[0].file_path}`}
                                        alt="attachment"
                                        style={{ width: '100%', height: '100px', objectFit: 'cover', borderRadius: '4px', marginTop: '0.25rem' }}
                                    />
                                </div>
                            )}

                            <select
                                value={t.status}
                                onChange={(e) => handleUpdateTask(t.id, { status: e.target.value })}
                                style={{ width: '100%', padding: '0.25rem', marginTop: '0.5rem', borderRadius: '4px', border: '1px solid #ccc' }}
                            >
                                <option value="pending">待辦</option>
                                <option value="in_progress">進行中</option>
                                <option value="completed">已完成</option>
                                <option value="issue">異常</option>
                            </select>

                            {t.is_draft && (
                                <button
                                    onClick={() => handleUpdateTask(t.id, { is_draft: false })}
                                    style={{ width: '100%', marginTop: '0.5rem', padding: '0.25rem', background: '#10B981', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem' }}
                                >
                                    ✅ 定稿 (Submit Final)
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>
        );
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <h2 style={{ color: 'var(--primary-color)', margin: 0 }}>現場任務管理</h2>
                {isManager && (
                    <button
                        onClick={() => setShowModal(true)}
                        style={{ padding: '0.75rem 1.5rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}
                    >
                        + 新增任務回報
                    </button>
                )}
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

            {/* Search Bar */}
            {projects.length > 0 && selectedProjectId && (
                <div style={{ marginBottom: '1.5rem' }}>
                    <input
                        type="text"
                        placeholder="🔍 搜尋任務名稱或位置..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ width: '100%', maxWidth: '400px', padding: '0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '1rem' }}
                    />
                </div>
            )}

            {projects.length > 0 && selectedProjectId && (
                <div style={{ display: 'flex', gap: '1rem', overflowX: 'auto', paddingBottom: '1rem' }}>
                    {renderTaskCol('pending', '待辦', '#9CA3AF')}
                    {renderTaskCol('in_progress', '進行中', '#3B82F6')}
                    {renderTaskCol('completed', '已完成', '#10B981')}
                    {renderTaskCol('issue', '異常', '#EF4444')}
                </div>
            )}

            {/* Create Task / Upload Modal */}
            {showModal && (
                <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '1rem' }}>
                    <div style={{ background: 'white', borderRadius: '8px', padding: '2rem', width: '100%', maxWidth: '500px', maxHeight: '90vh', overflowY: 'auto' }}>
                        <h3 style={{ margin: '0 0 1.5rem 0' }}>{isManager ? '新增任務' : '現場回報'}</h3>

                        <form onSubmit={handleSubmitTask} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>任務名稱 (必填)</label>
                                <input
                                    type="text"
                                    value={newTaskName}
                                    onChange={e => setNewTaskName(e.target.value)}
                                    required
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                    placeholder="例如: 1F-C1 柱鋼筋工程"
                                />
                            </div>

                            <div>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>物件位置 / Where</label>
                                {buildingObjects.length > 0 ? (
                                    <select
                                        value={selectedBuildingObjectId}
                                        onChange={e => {
                                            setSelectedBuildingObjectId(e.target.value);
                                            setNewLocation(''); // clear legacy
                                        }}
                                        style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}
                                    >
                                        <option value="">-- 手動輸入 (如果您尚未建立物件) --</option>
                                        {buildingObjects.map(bo => (
                                            <option key={bo.id} value={bo.id}>{bo.name} {bo.floor ? `(${bo.floor})` : ''}</option>
                                        ))}
                                    </select>
                                ) : null}

                                <input
                                    type="text"
                                    value={newLocation}
                                    onChange={e => {
                                        setNewLocation(e.target.value);
                                        setSelectedBuildingObjectId(''); // clear ID association
                                    }}
                                    style={{ width: '100%', padding: '0.75rem', borderRadius: '4px', border: '1px solid var(--border-color)', marginTop: buildingObjects.length > 0 ? '0.5rem' : 0 }}
                                    placeholder="例如: 一樓 C1 區 (手動輸入)"
                                />
                            </div>

                            <div style={{ background: '#F3F4F6', padding: '1rem', borderRadius: '6px', border: '1px dashed #9CA3AF' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>📸 拍攝現場照片 (支援手機相機)</label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    capture="environment" /* 提示手機開啟後置相機 */
                                    ref={fileInputRef}
                                    onChange={e => setSelectedFile(e.target.files[0])}
                                    style={{ width: '100%', display: 'none' }}
                                />
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current.click()}
                                    style={{ width: '100%', padding: '1rem', background: 'white', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
                                >
                                    {selectedFile ? `✅ 已選擇 (${selectedFile.name})` : '📷 點擊開啟相機或選擇照片'}
                                </button>
                            </div>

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
                                    onClick={() => setIsDraft(true)}
                                    disabled={loading}
                                    style={{ flex: 1, padding: '0.75rem', background: '#F59E0B', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                                >
                                    {loading ? '儲存中...' : '暫存為未定稿'}
                                </button>
                                <button
                                    type="submit"
                                    onClick={() => setIsDraft(false)}
                                    disabled={loading}
                                    style={{ flex: 1, padding: '0.75rem', background: 'var(--primary-color)', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                                >
                                    {loading ? '上傳中...' : '定稿送出'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
