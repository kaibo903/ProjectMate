import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import '../App.css'; // 共用樣式

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');

        try {
            const formData = new URLSearchParams();
            formData.append('username', email); // FastAPI OAuth2 expects 'username'
            formData.append('password', password);

            const response = await api.post('/auth/login', formData, {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
            });

            localStorage.setItem('access_token', response.data.access_token);
            localStorage.setItem('user', JSON.stringify(response.data.user));

            // 登入成功後導向專案選擇頁
            navigate('/projects');

        } catch (err) {
            if (err.response?.status === 401) {
                setError('帳號或密碼錯誤');
            } else {
                setError('登入失敗，請稍後再試');
            }
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <h1 className="project-title">ProjectMate</h1>
                <p className="subtitle">營建品質管理系統</p>

                {error && <div style={{ color: 'red', marginBottom: '1rem', fontSize: '0.9rem' }}>{error}</div>}

                <form onSubmit={handleLogin} className="login-form">
                    <div className="form-group">
                        <label htmlFor="email">使用者帳號 (Email)</label>
                        <input
                            type="email"
                            id="email"
                            placeholder="請輸入註冊的信箱"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">使用者密碼</label>
                        <input
                            type="password"
                            id="password"
                            placeholder="請輸入密碼"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="login-button">
                        登入系統
                    </button>
                </form>
                <div className="forgot-password" style={{ marginTop: '1.5rem', lineHeight: '1.6', fontSize: '0.9rem', color: '#6B7280' }}>
                    <p style={{ margin: 0 }}><strong>👨‍💼 專案經理 (可新增/編輯)：</strong></p>
                    <p style={{ margin: '0 0 0.5rem 0' }}>manager@projectmate.com / 123456</p>
                    <p style={{ margin: 0 }}><strong>👷 作業工程師 (僅檢視/回報)：</strong></p>
                    <p style={{ margin: 0 }}>engineer@projectmate.com / 123456</p>
                </div>
            </div>
        </div>
    );
}
