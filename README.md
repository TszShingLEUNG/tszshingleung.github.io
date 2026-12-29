# 日宅（`tszshingleung.github.io`）

**日宅**是個人網頁專案家族的統一主頁與共用設計層，整合：

- **eTravel**（`/travel-planner/`）— 暖紙手帳風協作旅遊規劃器
- **Study Flow**（`/study-flow/`）— 手機優先 AI 個人溫習空間
- **動漫周邊情報站**（`/anime-radar/`，預留擴充）— 定時追蹤自選動漫周邊情報的個人雷達站

## 特色架構

- **單一清單驅動全站（`shared/apps.json`）**：日後新增第 3 個、第 4 個網站時，只需修改 `shared/apps.json`，主頁 Bento 卡片與所有網站頂部的「日宅 App 切換器」都會自動同步。
- **對外作品集＋可選個人工作台**：公開訪客可直接瀏覽所有網站介紹；本人可點擊右上角「個人工作台」以現有 Supabase 帳戶登入，唯讀預覽 eTravel 雲端行程與 Study Flow 溫習／考試倒數（登入憑證僅存於目前分頁的 `sessionStorage`，最長 4 小時）。
- **設計規範文件**：詳見 [`DESIGN.md`](./DESIGN.md)。

## 部署至 GitHub Pages

1. 在 GitHub 建立名為 `tszshingleung.github.io` 的公開儲存庫，將本資料夾內容推送至 `main` 分支根目錄。
2. 於儲存庫 **Settings → Pages** 選擇 `main` 分支與 `/` 根目錄發佈，網址將自動為 `https://tszshingleung.github.io/`。
3. 在 Supabase Dashboard 的 **Authentication → URL Configuration → Redirect URLs** 新增 `https://tszshingleung.github.io/`（保留原有的 `travel-planner` 與 `study-flow` 網址）。
