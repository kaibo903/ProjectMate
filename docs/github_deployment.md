# 如何將專案上傳至 GitHub

把本地專案推送到 GitHub 的基本步驟如下：

## 1. 建立本地 Git 儲存庫
如果專案還沒初始化過 Git，請在專案根目錄打開終端機執行：
```bash
git init
```

## 2. 暫存並提交檔案
將所有檔案加到 Git 追蹤並建立第一個提交 (Commit)：
```bash
git add .
git commit -m "Initial commit"
```

## 3. 在 GitHub 建立 Remote Repository
1. 登入 GitHub，點擊右上角 `+` 選擇 **New repository**。
2. 填寫專案名稱（例如 `ProjectMate`）。
3. **不要**勾選新增 README / .gitignore / license（保持空白的 Repo，以免和本地檔案衝突）。
4. 點選 **Create repository**。

## 4. 連結遠端並推送程式碼
複製剛剛建立好的 GitHub Repo 網址，在終端機執行：
```bash
# 確保預設分支為 main
git branch -M main

# 新增遠端節點 (把裡面的網址換成你的)
git remote add origin https://github.com/你的帳號/你的專案名稱.git

# 推送本地程式碼到 GitHub
git push -u origin main
```

---

> **補充：如果是要將靜態網頁「部署」(Host) 在 GitHub Pages：**
> 如果你的專案是純前端 (HTML/CSS/JS) 或使用 Vite/React/Vue 打包的靜態檔，推送到 GitHub 後：
> 1. 到 GitHub 專案頁面的 **Settings** > **Pages**。
> 2. Source 選擇 **Deploy from a branch**。
> 3. Branch 選擇 `main` (或是你打包輸出的 `gh-pages` 分支)，搭配對應的資料夾 (如 `/root` 或 `/docs`)，並點擊 Save。
> 4. 等待幾分鐘後，GitHub 會提供你一個公開的網址來觀看你的網頁。
