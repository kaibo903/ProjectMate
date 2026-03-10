# 資料庫建立說明 (PostgreSQL)

本指南說明如何在 Windows 上建立 ProjectMate 所需的 PostgreSQL 資料庫實例並提供 Backend 連線。您已經安裝了 PostgreSQL，接下來我們需要建立資料庫與使用者。

## 1. 啟動 pgAdmin 4 或 使用 psql
通常隨 PostgreSQL 一同安裝的工具是 **pgAdmin 4**（圖形化介面）或 **psql**（命令列工具）。您可以任選一種操作方式：

### 方式一：使用 psql (命令列介面)
1. 開啟 **SQL Shell (psql)** 或是終端機。
2. 以預設最高權限帳號 `postgres` 登入：
   ```bash
   psql -U postgres
   ```
   *系統會提示您輸入安裝 PostgreSQL 時所設定的 `postgres` 密碼。*
3. 成功登入後，使用以下指令建立資料庫與使用者密碼：
   ```sql
   -- 建立專案資料庫
   CREATE DATABASE projectmate_db;
   
   -- 建立新的資料庫使用者 (可選，也可以直接用 postgres 帳戶)
   CREATE USER pm_user WITH ENCRYPTED PASSWORD 'your_secure_password';
   
   -- 將該資料庫的所有權限授予使用者
   GRANT ALL PRIVILEGES ON DATABASE projectmate_db TO pm_user;
   
   -- 離開 psql
   \q
   ```

### 方式二：使用 pgAdmin 4 (圖形介面)
1. 對於不習慣命列的開發者，可以直接打開 **pgAdmin 4**。
2. 左側伺服器列表點開 `PostgreSQL 1X` 並輸入密碼連線。
3. 於 **Databases** 節點點擊滑鼠右鍵，選擇 **Create -> Database...**
4. 在跳出的對話方塊中：
   * **Database**: `projectmate_db`
   * **Owner**: `postgres` (或自建的 owner)
5. 點擊 **Save** 完成建立。

---

## 2. 測試資料庫連線與環境變數設定
後端 FastAPI 專案需要連線至此資料庫，為確保資安，這部份設定會被放置在 `.env` 中，不會推送到 GitHub。

1. 在專案的根目錄複製 `.env.example` 並更名為 `.env`。
2. 在 `.env` 檔中修改 `DATABASE_URL` 格式如下：
   ```env
   # postgresql://[使用者帳號]:[密碼]@[主機與埠號]/[資料庫名稱]
   DATABASE_URL=postgresql://postgres:my_password@localhost:5432/projectmate_db
   ```
   *若您剛才建立了 `pm_user`，請記得將 `postgres` 替換。*

## 3. 使用 Alembic 管理資料庫遷移 (Migrations)
在 FastAPI 與 SQLAlchemy 開發環境中，表格建立仰賴遷移工具 **Alembic**。
1. 開啟終端機並啟動虛擬環境（建議）。
2. 在專案中有 `alembic.ini` 與 `migrations/` 的目錄底下，執行以下指令讓剛才空無一物的 `projectmate_db` 長出關聯表格：
   ```bash
   alembic upgrade head
   ```
3. 若沒有報錯，代表系統資料庫結構已順利安裝完成。
