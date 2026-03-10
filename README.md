# ProjectMate

本專案依據《Projectmate使用者手冊 Ver2.2.pdf》設計為一個協助營建業之專案管理系統，聚焦於品質、進度、成本之管控，系統將採用任務導向的 WBS (Work Breakdown Structure) 來追蹤與管理各式物件、工項與關聯人員。

## 技術棧 (Tech Stack)
- **前端 (Frontend)**: React
- **後端 (Backend)**: FastAPI (Python)
- **資料庫 (Database)**: PostgreSQL
- **版本控制 (VCS)**: Git
- **CI/CD 建置與靜態網頁發布**: GitHub Actions + GitHub Pages

## 紀錄與操作指南文件
為確保每位開發者能夠快速上手，相關設定說明皆放在 `docs/` 資料夾內：

1. **[資料庫建立說明](docs/database_setup.md)**：包含如何建立 `projectmate_db` 及 FastAPI 連線環境變數設定。
2. **[Git 版本控制管理指南](docs/git_setup.md)**：包含 Git 的基本操作指令與 GitHub 遠端推播流程。
3. **[GitHub Pages 發布說明](docs/github_pages_deployment.md)**：解說 `.github/workflows/deploy.yml` 腳本的運作原理與前端部署。

## 開發前置準備
1. **設定環境變數**：請將根目錄的 `.env.example` 複製一份並重新命名為 `.env`，調整裡面的 `DATABASE_URL` 與 `SECRET_KEY` 等設定。
2. **.gitignore**：已針對 Node.js 與 Python 等快取與隱私檔案完成配置，請勿將專案 `*.env`、`node_modules/` 或是 `__pycache__` 推送至線上版本庫。

## 目前進度紀錄
- [x] 成功解析《Projectmate使用者手冊 Ver2.2.pdf》需求。
- [x] 生成並確認 FastAPI 與 React 專案實作計畫 (`implementation_plan.md`)。
- [x] 已準備 `.env.example`、`.gitignore` 環境範本檔。
- [x] 已新增 `.github/workflows/deploy.yml` 以利後續將前端成果串聯至 GitHub Pages。
- [x] 產出專案管理文件集 (`database_setup.md`, `git_setup.md`, `github_pages_deployment.md`)。
