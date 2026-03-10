# Git 版本控制管理指南

本文件說明 ProjectMate 開發期間如何運用 Git 進行版控管理與推播至遠端伺服器 (GitHub)。專案中已設定好適合前後端專案的 `.gitignore`。

## 1. 建立區域版本庫 (Local Repository)
若資料夾內還沒有 `.git` 隱藏資料夾，請依循以下步驟進行初始化：
1. 開啟終端機或 PowerShell 並切換至專案根目錄 (`C:\Users\EB502\Desktop\ProjectMate`)。
2. 執行：
   ```bash
   git init
   ```
3. 此時 Git 即開始追蹤專案，且由於根目錄已有 `.gitignore`，所以不用擔心 `node_modules` 與 `__pycache__` 等自動生成檔案被納入管理。

## 2. 加入變更並留下紀錄 (Commit)
當你增加或修改了檔案，想紀錄一個里程碑時，可進行以下兩個步驟：
### 2.1 暫存變更 (Git Add)
您可以一次新增所有檔案：
```bash
git add .
```
若只想加入特定檔案（例如：剛完成的新增介面）：
```bash
git add frontend/src/components/CreateTask.jsx
```

### 2.2 提交變更 (Git Commit)
請留下有意義且清楚扼要的提交訊息（Message）以便日後查閱：
```bash
git commit -m "feat: 實作手冊第五章任務管理介面"
```
常見的訊息前綴 (Conventional Commits)：
- `feat:` 新增功能
- `fix:` 修補 Bug
- `docs:` 編輯文件
- `style:` 單純程式碼排版調整
- `refactor:` 重構既有程式碼
- `chore:` 其他構建過程或輔助工具的變動 (如更新依賴檔)

## 3. 將程式推播至 GitHub (Push)
如果您還沒有在 GitHub 建立遠端資料庫 (Repository)：
1. 登入 GitHub 並點擊右上角的 **+** 號 -> **New repository**。
2. 填寫名稱（如 `ProjectMate`），可設為 Public 或 Private。
3. 建立後，在 Local 端執行 GitHub 提供的連線指令：
   ```bash
   git remote add origin https://github.com/YourUsername/ProjectMate.git
   ```
4. 確認您的分支名稱（預設可能會是 `master`，建議修改為 `main`）：
   ```bash
   git branch -M main
   ```
5. 將專案推播到 GitHub 並建立上游追蹤關係：
   ```bash
   git push -u origin main
   ```
之後的每一次 Commit 完成，你只需要執行：
```bash
git push
```
即可自動同步到 GitHub。

## 4. 專案分支策略 (Branching)
專案建議實踐基礎的 Github Flow 手法：
1. **主幹道 (main)**：隨時保持可正常運行、準備上線的狀態。
2. **新增功能**：切換到新分支撰寫：
   ```bash
   git checkout -b feature/auth-system
   ```
3. 等到功能寫完後，Commit 變更，再發布 Pull Request 或自行合併回 main 分支：
   ```bash
   git checkout main
   git merge feature/auth-system
   ```
