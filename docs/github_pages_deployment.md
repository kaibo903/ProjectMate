# 部署 React 至 GitHub Pages (搭配 GitHub Actions)

本指南說明如何透過我們建立好的 GitHub Actions 工作流（`.github/workflows/deploy.yml`）全自動發布編譯後的靜態前端網頁至 GitHub Pages。
請注意：因您使用 React 製作前端，若有包含前端路由 (如 React Router)，靜態網址可能會面臨重新整理回傳 404 問題，本文亦提供解決方案說明。

## 1. 確保 Github Repository 權限已開啟
開始之前，您必須確保該 GitHub 儲存庫允許使用 GitHub Actions 為您進行部署：
1. 在 GitHub 上進入該 Repository 的 **Settings** (設定) 分頁。
2. 點擊左側邊欄底下的 **Pages**。
3. 找到 **Build and deployment** 區塊：
   - 將 **Source** 下拉選單改為 **GitHub Actions**。

## 2. 理解現有工作流程檔 (Workflow)
系統已於 `.github/workflows/deploy.yml` 建立流程。
此腳本的核心為：**只要推播 `main` 分支**，就會觸發遠端的主機自動執行：
1. `npm ci` 安裝依賴庫。
2. `npm run build` 打包前端與壓縮（建立於 `dist` 或 `build` 目錄）
3. 利用 Actions 將靜態檔案推送到 GitHub 專屬的部署網址。
*(備註：請依據您使用的打包工具 Create-React-App 或者 Vite 修改 deploy.yml 中打包目錄的路徑設定，腳本內有註解引導).*

## 3. 修改 `package.json` 中的首頁位址 (若是 CRA 環境)
如果您使用的是 Create React App，請在前端子資料夾的 `package.json` 中加上：
```json
{
  "name": "projectmate-frontend",
  ...
  "homepage": "https://<你的GitHub帳號>.github.io/<此專案名稱>/",
  ...
}
```
如果您使用 Vite，則需要修改 `vite.config.js`：
```javascript
export default defineConfig({
  base: '/<此專案名稱>/', 
  // 其他設定...
})
```

## 4. 解決 SPA 重新整理報錯 404 的問題
GitHub Pages 原本不支援單頁應用程式（Single Page Application）的動態路由。
使用者在切換頁面（例如 `your_url.io/dashboard`）時沒問題，但一按 **重新整理**，GitHub 找不到名稱為 dashboard 的 html 檔案就會回報 `404 Not Found`。

**解決方案（HashRouter 方案）**：
最簡便的設定就是使用 `HashRouter`（網址看起來會有一個 `#`，例如 `/#/dashboard`）。在 React Router 請使用：
```javascript
import { HashRouter as Router } from 'react-router-dom';

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  );
}
```
若您堅持使用 `BrowserRouter`，可能需要在 `public` 建立一個自動導向用的 `404.html` 腳本（俗稱 SPA fallback trick），然而這不是官方支援的行為。

## 5. 推播並觀察自動部署結果
1. 將改動提交至 git 並 push 至遠端：
   ```bash
   git add .
   git commit -m "chore: setup github pages deployment"
   git push origin main
   ```
2. 點開 GitHub 的 **Actions** 頁籤。
3. 應該可以看到名為 `Deploy React App to GitHub Pages` 的流程正在運行。
4. 當它亮起綠色的勾勾 (🟢) 代表發布成功！
5. 前往您的網站：`https://<你的GitHub帳號>.github.io/<此專案名稱>/` 即可察看結果。
