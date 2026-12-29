# 高美濕地 3D 導覽

用瀏覽器走進台中高美濕地。網站以即時 3D 場景介紹濕地與週邊景點、必拍亮點、交通方式與入園規範，並提供 14 站台灣中文語音導覽。

**[開啟網站](https://isvincent.github.io/3D-Gaomei-Wetlands/)**

![桌面版畫面](docs/screenshot-desktop.jpg)

純靜態網站，不需要建置、不需要 API 金鑰，上傳 GitHub 後開啟 Pages 就能使用。

## 主要功能

| 項目 | 內容 |
| --- | --- |
| 3D 場景 | 木棧道、海堤、燈塔、遊客服務中心、景觀橋、風車群、公車站、停車場、聚落，皆為程式建立的幾何模型 |
| 自動導覽 | 14 站語音連播，鏡頭、時間與潮位會跟著切換，逐句顯示字幕 |
| 手動導覽 | 上一站、下一站、任選站點，點一下文稿中的句子就能從該句播放 |
| 自由探索 | 旋轉、縮放、木棧道步行模式、望遠鏡模式、回到全景 |
| 人物互動 | 點選遊客、巡守員、賞鳥者等人物會回應 |
| 會動的物件 | 風車、公車、汽車、漁船、單車、鳥群、招潮蟹、閘門 |
| 物理互動 | 淨灘體驗區可拖曳垃圾，有重量與碰撞 |
| 儀表板 | 風速、潮位、發電量、天氣，可調整時刻、潮位、風速、風向、雲量與個別風車 |
| 展廳螢幕 | 潮汐、風力、氣象、物種圖鑑、場景攝影機、指針儀表 |
| 週邊地圖 | 13 個地點、一日遊路線、Google 地圖導航連結 |
| 開放時段試算 | 輸入滿潮時間，依公告原則推算木棧道可通行時段 |
| RWD 與 PWA | 支援桌面、平板、手機直式與橫式，可安裝到主畫面並離線開啟 |

## 操作方式

| 動作 | 電腦 | 手機 |
| --- | --- | --- |
| 旋轉 | 左鍵拖曳 | 單指拖曳 |
| 縮放 | 滾輪 | 雙指縮放 |
| 平移 | 右鍵拖曳、W A S D、方向鍵 | 雙指平移 |
| 前往某處 | 雙擊地面 | 點兩下地面 |
| 回到全景 | 「回到全景」按鈕或 H | 「回到全景」按鈕 |
| 播放或暫停 | 空白鍵 | 播放按鈕 |
| 換站 | N 下一站、P 上一站 | 箭頭按鈕 |

## 上傳到 GitHub 並開啟網站

### 方法一：網頁上傳（不需要安裝 Git）

1. 到 <https://github.com/new> 建立新的 Public 儲存庫，例如 `3D-Gaomei-Wetlands`。
2. 在儲存庫頁面選 **Add file › Upload files**。
3. 把本資料夾**裡面的全部內容**拖進去，按 **Commit changes**。`index.html` 必須在儲存庫的最上層。
4. 到 **Settings › Pages**，Source 選 **Deploy from a branch**，Branch 選 `main` 與 `/(root)`，按 **Save**。
5. 等候一兩分鐘，網址會是 `https://你的帳號.github.io/3D-Gaomei-Wetlands/`。

以 `.` 開頭的檔案（`.nojekyll`、`.gitignore`、`.github`）若沒有上傳成功，網站仍可用上述方式運作。

### 方法二：Git 指令

```bash
git init
git add .
git commit -m "高美濕地 3D 導覽"
git branch -M main
git remote add origin https://github.com/你的帳號/3D-Gaomei-Wetlands.git
git push -u origin main
```

使用這個方法時，也可以在 **Settings › Pages** 把 Source 改成 **GitHub Actions**，由 `.github/workflows/pages.yml` 自動部署。兩種 Source 擇一即可。

## 在自己的電腦執行

瀏覽器不允許直接點兩下 `index.html` 載入模組，請啟動任一種本機伺服器：

```bash
python -m http.server 8123
```

再開啟 <http://localhost:8123/>。開發時可用 `http://localhost:8123/?nosw` 略過離線快取。

## 檔案架構

```text
3D-Gaomei-Wetlands/
├─ index.html              首頁
├─ 404.html                找不到頁面時顯示
├─ manifest.webmanifest    PWA 設定
├─ sw.js                   離線快取
├─ css/style.css           版面與 RWD
├─ js/
│  ├─ main.js              渲染器、鏡頭、點選、步行與望遠鏡
│  ├─ data.js              導覽稿、景點、交通、規範、人物對話
│  ├─ tour.js              導覽流程
│  ├─ speech.js            台灣語音與字幕
│  ├─ audio.js             環境音、配樂、音效
│  ├─ ui.js                面板、儀表板、標籤
│  ├─ map.js               週邊地圖
│  ├─ weather.js           天氣、日出日落、開放時段試算
│  ├─ store.js             偏好設定
│  └─ world/
│     ├─ env.js            天空、陽光、海水、泥灘、分區
│     ├─ nature.js         莞草、樹木、鳥、招潮蟹、彈塗魚
│     ├─ buildings.js      燈塔、木棧道、遊客中心、橋、風車
│     ├─ people.js         人物與動作
│     ├─ vehicles.js       公車、汽車、船、單車
│     ├─ screens.js        看板、螢幕、指針儀表
│     ├─ clean.js          淨灘物理互動
│     └─ util.js           共用工具
├─ icons/                  App 圖示
├─ docs/                   截圖
├─ vendor/                 第三方函式庫（已內含）
├─ .github/workflows/pages.yml
├─ .nojekyll
├─ .gitignore
├─ LICENSE
└─ THIRD_PARTY_NOTICES.md
```

## 使用技術

| 技術 | 版本 | 用途 |
| --- | --- | --- |
| Three.js | 0.188 | 3D 模型、光影、水面反射、後製 |
| Rapier | 0.21.0 | 淨灘區物理模擬 |
| Tone.js | 15.1.22 | 風聲、浪聲、鳥鳴、配樂與音效合成 |
| GSAP | 3.15.1 | 鏡頭飛行與數值動畫 |
| MapLibre GL JS | 6.23.1 | 週邊 3D 地圖 |
| Web Speech API | 瀏覽器內建 | 語音導覽 |

Babylon.js 與 CesiumJS 的功能分別和 Three.js、MapLibre 重疊。為了讓手機載入更快，本專案沒有同時放入。

## 語音說明

- 預設使用 `zh-TW` 台灣中文語音，實際聲音由使用者的作業系統與瀏覽器提供。
- 裝置沒有台灣語音時，會提示並以字幕導覽，也可在「設定」選擇其他中文語音。
- Windows 可到「設定 › 時間與語言 › 語音」新增中文（台灣），Microsoft Edge 另有較自然的線上語音。

## 哪些是真實資料，哪些是模擬

| 內容 | 性質 |
| --- | --- |
| 現場天氣 | Open-Meteo 即時資料，屬模式推估，不是測站觀測 |
| 日出日落 | 依高美濕地座標與當天日期計算 |
| 場景潮位、開放狀態看板 | 情境模擬，可自行調整 |
| 公車到站時間 | 示意，不是實際班次 |
| 風車轉速與發電量 | 教學模型，不是台電資料 |
| 場景大小與距離 | 為方便導覽而縮短，不是測繪成果 |

**出發前請以官方公告為準。** 木棧道開放時間會隨潮汐與天候改變。

## 內容來源

查證日期：2026 年 12 月 29 日。

- [高美野生動物保護區申請進入注意須知（臺中市政府）](https://www.links.taichung.gov.tw/media/801216/%E9%AB%98%E7%BE%8E%E9%87%8E%E7%94%9F%E5%8B%95%E7%89%A9%E4%BF%9D%E8%AD%B7%E5%8D%80-%E7%94%B3%E8%AB%8B%E9%80%B2%E5%85%A5%E6%B3%A8%E6%84%8F%E9%A0%88%E7%9F%A5.pdf)
- [高美濕地（交通部觀光署）](https://www.taiwan.net.tw/m1.aspx?sNo=0001016&id=R117)
- [高美濕地遊客服務中心（清水區公所）](https://www.qingshui.taichung.gov.tw/982244/982418/982558/982565/1475550)
- [高美燈塔歷史建築資料（臺中市文化資產處）](https://www.tchac.taichung.gov.tw/historybuilding?uid=34&pid=214)
- [清水區未來 30 天潮汐預報（中央氣象署）](https://www.cwa.gov.tw/V8/C/M/Fishery/tide_30day_MOD/T600012.html)
- [木棧道開放原則（Inside Taichung）](https://insidetaichung.com/zh-tw/things-to-do/gaomei-wetlands/)
- [309 路公車搭乘說明（mrmantter）](https://www.mrmantter.com/post/taichung-station-to-gaomei-wetlands-bus-309-guide)
- 週邊景點座標：[OpenStreetMap](https://www.openstreetmap.org/copyright)

停車費、假日交通管制時段與海洋館票價來自旅遊文章，可能變動。遊客中心與燈塔的開放時間，不同來源寫法不一。

## 修改內容

- 導覽稿、景點與規範都在 `js/data.js`，直接修改文字即可。
- 修改後請把 `sw.js` 的 `VERSION` 加 1，回訪者才會盡快取得新版。
- 若改用其他網址發布，請一併修改 `index.html` 的 `og:image`，社群分享縮圖才會正確。

## 隱私

網站沒有帳號、追蹤或 Cookie，偏好設定只存在使用者的瀏覽器。執行時會連線到 Google Fonts（字型）、Open-Meteo（天氣），開啟地圖時會連線到 OpenFreeMap。

## 授權

本專案程式碼採 [MIT 授權](LICENSE)。`vendor/` 內的函式庫依各自授權，見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。本站為教育與導覽用途，並非政府機關官方網站。
