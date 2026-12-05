(() => {
    'use strict';

    const boot = () => {
        const chat = document.querySelector('#chat');
        const sheld = document.getElementById('sheld');
        if (!chat || !sheld || document.getElementById('sf-fab')) return;

        const STORAGE_KEY = 'st_folio_reader_v1';
        const DB_NAME = 'st_folio_reader_assets';
        const DB_STORE = 'assets';
        const MAX_BG = 6;

        /* ---- 精致线性矢量图标集（彻底移除廉价 Emoji 与粗糙字符符号） ---- */
        const ICONS = {
            fabBook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.2C10.2 4.9 7.6 4.4 4.8 4.6A1.8 1.8 0 0 0 3 6.4v11.1c0 .95.78 1.7 1.73 1.66 2.75-.12 5.27.42 7.27 1.84 2-1.42 4.52-1.96 7.27-1.84A1.7 1.7 0 0 0 21 17.5V6.4a1.8 1.8 0 0 0-1.8-1.8c-2.8-.2-5.4.3-7.2 1.6Z"/><path d="M12 6.2V21"/><path d="M17.8 4.65v5.15l-1.3-.95-1.3.95V4.9"/></svg>',
            more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.25" fill="currentColor"/><circle cx="12" cy="12" r="1.25" fill="currentColor"/><circle cx="19" cy="12" r="1.25" fill="currentColor"/></svg>',
            toc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none"/></svg>',
            sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
            prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
            next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
            close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
            minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
            plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
            imagePlus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/></svg>'
        };

        const DEFAULTS = {
            paper: '#d4dae0',
            ink: '#2d3540',
            fontSize: 17,
            lineHeight: 1.9,
            paraGap: 0.95,
            sideSpace: 24,
            topSpace: 16,
            bottomSpace: 18,
            flipMode: 'curl',
            hideFloat: false,
            backgroundId: null,
            backgroundEnabled: false,
            floatX: 1,
            floatY: 0.56
        };

        const THEMES = [
            { name: '雾蓝纸', paper: '#d4dae0', ink: '#2d3540' },
            { name: '素宣白', paper: '#f3efe6', ink: '#322d26' },
            { name: '暖杏黄', paper: '#e7dac2', ink: '#3e3326' },
            { name: '竹影绿', paper: '#d6e2d3', ink: '#263529' },
            { name: '深石板', paper: '#1e222a', ink: '#cdd5e0' },
            { name: '夜墨黑', paper: '#141517', ink: '#b9bec6' }
        ];

        const FLIPS = [
            ['curl', '仿真'],
            ['cover', '覆盖'],
            ['slide', '平移'],
            ['vertical', '上下'],
            ['none', '无动画']
        ];

        const settings = Object.assign({}, DEFAULTS);
        try { Object.assign(settings, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')); } catch {}
        if (!['curl', 'cover', 'slide', 'vertical', 'none'].includes(settings.flipMode)) settings.flipMode = 'curl';

        let enabled = false;
        let active = null;
        let activeIndex = 0;
        let page = 0;
        let frame = 0;
        let turning = null;
        let seeking = false;
        let wasKbOpen = false;
        let lockedSheldH = 0;
        let unlockTimer = null;
        let lastBarCloseTime = 0;
        let origThemeColor = null;
        let vpRaf = 0;
        let toastTimer = null;
        let infoMessage = null;
        let infoTimer = null;
        let loadingEarlier = false;
        let dirSig = '';
        let dbPromise = null;
        let backgrounds = [];
        let bgBusy = false;
        let currentBaseBg = settings.paper;

        const saveSettings = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch {} };
        const messages = () => [...chat.querySelectorAll('.mes[mesid]')];

        /* ---- 动态色彩推导公式（高纯度 + 低明度衍生强调色，并支持背景图取色） ---- */
        function hexToRgb(hex) {
            const s = String(hex || '').trim().replace(/^#/, '');
            if (s.length === 3) {
                return [
                    parseInt(s[0] + s[0], 16) || 0,
                    parseInt(s[1] + s[1], 16) || 0,
                    parseInt(s[2] + s[2], 16) || 0
                ];
            }
            if (s.length >= 6) {
                return [
                    parseInt(s.slice(0, 2), 16) || 0,
                    parseInt(s.slice(2, 4), 16) || 0,
                    parseInt(s.slice(4, 6), 16) || 0
                ];
            }
            return [212, 218, 224];
        }

        function rgbToHex(r, g, b) {
            const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
            return `#${c(r)}${c(g)}${c(b)}`;
        }

        function rgbToHsb(r, g, b) {
            const nr = r / 255, ng = g / 255, nb = b / 255;
            const max = Math.max(nr, ng, nb), min = Math.min(nr, ng, nb);
            const d = max - min;
            let h = 0;
            if (d > 0) {
                if (max === nr) h = ((ng - nb) / d + (ng < nb ? 6 : 0)) * 60;
                else if (max === ng) h = ((nb - nr) / d + 2) * 60;
                else h = ((nr - ng) / d + 4) * 60;
            }
            const s = max === 0 ? 0 : (d / max) * 100;
            const v = max * 100;
            return [h, s, v];
        }

        function hsbToRgb(h, s, v) {
            const nh = ((h % 360) + 360) % 360;
            const ns = Math.max(0, Math.min(100, s)) / 100;
            const nv = Math.max(0, Math.min(100, v)) / 100;
            const c = nv * ns;
            const x = c * (1 - Math.abs(((nh / 60) % 2) - 1));
            const m = nv - c;
            let r1 = 0, g1 = 0, b1 = 0;
            if (nh < 60) [r1, g1, b1] = [c, x, 0];
            else if (nh < 120) [r1, g1, b1] = [x, c, 0];
            else if (nh < 180) [r1, g1, b1] = [0, c, x];
            else if (nh < 240) [r1, g1, b1] = [0, x, c];
            else if (nh < 300) [r1, g1, b1] = [x, 0, c];
            else [r1, g1, b1] = [c, 0, x];
            return [(r1 + m) * 255, (g1 + m) * 255, (b1 + m) * 255];
        }

        function hsbToHex(h, s, v) {
            const [r, g, b] = hsbToRgb(h, s, v);
            return rgbToHex(r, g, b);
        }

        function relLuminance(r, g, b) {
            const f = v => {
                const n = v / 255;
                return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4);
            };
            return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        }

        function contrastRatio(l1, l2) {
            return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
        }

        function extractImageColor(img) {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = 24;
                canvas.height = 24;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                if (!ctx) return null;
                ctx.drawImage(img, 0, 0, 24, 24);
                const { data } = ctx.getImageData(0, 0, 24, 24);
                let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
                for (let i = 0; i < data.length; i += 4) {
                    const a = data[i + 3] / 255;
                    if (a < 0.35) continue;
                    const px = (i / 4) % 24, py = Math.floor((i / 4) / 24);
                    const centerBias = 1.25 - 0.5 * (Math.hypot(px - 11.5, py - 11.5) / 16.5);
                    const w = a * centerBias;
                    rSum += data[i] * w;
                    gSum += data[i + 1] * w;
                    bSum += data[i + 2] * w;
                    wSum += w;
                }
                if (wSum > 0) return rgbToHex(rSum / wSum, gSum / wSum, bSum / wSum);
            } catch {}
            return null;
        }

        function derivePalette(baseHex, inkHex) {
            const [br, bg, bb] = hexToRgb(baseHex);
            const [ir, ig, ib] = hexToRgb(inkHex);
            const [hRaw, s, v] = rgbToHsb(br, bg, bb);
            const h = s < 1.5 ? 212 : hRaw;
            const baseLum = relLuminance(br, bg, bb);
            const inkLum = relLuminance(ir, ig, ib);
            const isDark = baseLum < 0.24;

            // 核心公式：将阅读背景色提升纯度 (S↑)、压低明度 (B↓) 得到图标、边框与滑块主色；深色背景下自动保证清晰可读度
            let accentHex;
            if (!isDark) {
                const sAcc = s < 2 ? 12 : Math.min(72, Math.round(s * 2.15 + 22));
                const vAcc = Math.max(28, Math.min(52, Math.round(v * 0.48)));
                accentHex = hsbToHex(h, sAcc, vAcc);
            } else {
                const sAcc = s < 2 ? 14 : Math.min(64, Math.round(s * 1.85 + 24));
                const vAcc = Math.min(82, Math.max(64, Math.round(84 - v * 0.55)));
                accentHex = hsbToHex(h, sAcc, vAcc);
            }

            let uiFg = inkHex;
            if (contrastRatio(baseLum, inkLum) < 3.2) {
                uiFg = isDark
                    ? hsbToHex(h, Math.min(16, Math.round(s * 0.45)), 92)
                    : hsbToHex(h, Math.min(28, Math.round(s * 0.85 + 8)), 20);
            }

            const [ar, ag, ab] = hexToRgb(accentHex);
            const [fr, fg, fb] = hexToRgb(uiFg);
            const accLum = relLuminance(ar, ag, ab);
            const accentFg = accLum > 0.40 ? '#181c22' : '#ffffff';

            return {
                uiBg: rgbToHex(br, bg, bb),
                uiFg,
                uiMuted: `rgba(${fr}, ${fg}, ${fb}, 0.62)`,
                uiCard: isDark ? `rgba(255, 255, 255, 0.06)` : `rgba(${ar}, ${ag}, ${ab}, 0.06)`,
                accent: accentHex,
                accentFg,
                accentSoft: `rgba(${ar}, ${ag}, ${ab}, ${isDark ? 0.20 : 0.13})`,
                border: `rgba(${ar}, ${ag}, ${ab}, ${isDark ? 0.28 : 0.22})`,
                borderStrong: `rgba(${ar}, ${ag}, ${ab}, ${isDark ? 0.44 : 0.36})`
            };
        }

        function showToast(msg) {
            let el = document.getElementById('sf-toast');
            if (!el) {
                el = document.createElement('div');
                el.id = 'sf-toast';
                document.body.appendChild(el);
            }
            el.textContent = msg;
            el.classList.add('show');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
        }

        const ROOT_LOCK_PROPS = [
            ['width', '100vw'],
            ['height', '100dvh'],
            ['min-height', '100dvh'],
            ['margin', '0px'],
            ['padding', '0px'],
            ['transform', 'none'],
            ['filter', 'none'],
            ['backdrop-filter', 'none'],
            ['-webkit-backdrop-filter', 'none'],
            ['perspective', 'none'],
            ['contain', 'none']
        ];
        let savedRootInline = null;

        function saveInlineProps(el, keys) {
            return keys.map(k => [k, el.style.getPropertyValue(k), el.style.getPropertyPriority(k)]);
        }
        function restoreInlineProps(el, saved) {
            if (!el || !saved) return;
            for (const [k, val, pri] of saved) {
                if (val) el.style.setProperty(k, val, pri);
                else el.style.removeProperty(k);
            }
        }

        function syncStatusBarColor(onMode) {
            let meta = document.querySelector('meta[name="theme-color"]');
            const keys = ['background-color', ...ROOT_LOCK_PROPS.map(([k]) => k)];
            if (onMode) {
                if (!meta) {
                    meta = document.createElement('meta');
                    meta.name = 'theme-color';
                    document.head.appendChild(meta);
                    origThemeColor = '';
                } else if (origThemeColor === null) {
                    origThemeColor = meta.getAttribute('content') || '';
                }
                if (!savedRootInline) {
                    savedRootInline = {
                        html: saveInlineProps(document.documentElement, keys),
                        body: saveInlineProps(document.body, keys)
                    };
                }
                meta.setAttribute('content', currentBaseBg);
                document.documentElement.style.setProperty('background-color', currentBaseBg, 'important');
                document.body.style.setProperty('background-color', currentBaseBg, 'important');
                for (const [k, v] of ROOT_LOCK_PROPS) {
                    document.documentElement.style.setProperty(k, v, 'important');
                    document.body.style.setProperty(k, v, 'important');
                }
            } else {
                if (meta && origThemeColor !== null) {
                    if (origThemeColor) meta.setAttribute('content', origThemeColor);
                    else meta.remove();
                    origThemeColor = null;
                }
                if (savedRootInline) {
                    restoreInlineProps(document.documentElement, savedRootInline.html);
                    restoreInlineProps(document.body, savedRootInline.body);
                    savedRootInline = null;
                }
            }
        }

        /* ---- IndexedDB 背景图片存储 ---- */
        function openDB() {
            if (dbPromise) return dbPromise;
            dbPromise = new Promise((resolve, reject) => {
                if (!window.indexedDB) return reject(new Error('No IDB'));
                const req = indexedDB.open(DB_NAME, 1);
                req.onupgradeneeded = () => {
                    if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE);
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            });
            return dbPromise;
        }
        const dbGet = key => openDB().then(db => new Promise((res, rej) => {
            const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key);
            req.onsuccess = () => res(req.result || null);
            req.onerror = () => rej(req.error);
        }));
        const dbPut = (key, val) => openDB().then(db => new Promise((res, rej) => {
            const tx = db.transaction(DB_STORE, 'readwrite');
            tx.objectStore(DB_STORE).put(val, key);
            tx.oncomplete = () => res();
            tx.onerror = () => rej(tx.error);
        }));
        async function prepareImage(item) {
            const url = URL.createObjectURL(item.blob);
            const img = new Image();
            img.src = url;
            try { await img.decode(); }
            catch { URL.revokeObjectURL(url); throw new Error('图片无法解析'); }
            const avgColor = item.avgColor || extractImageColor(img) || settings.paper;
            return { id: item.id, name: item.name, blob: item.blob, avgColor, url };
        }

        /* ---- 创建 UI 元素 ---- */
        const header = document.createElement('div');
        header.id = 'sf-header';
        const heading = document.createElement('div');
        heading.id = 'sf-heading';
        const infoBtn = document.createElement('button');
        infoBtn.id = 'sf-info-btn';
        infoBtn.type = 'button';
        infoBtn.setAttribute('aria-label', '消息信息与思维链');
        infoBtn.innerHTML = ICONS.more;
        header.append(heading, infoBtn);

        const footer = document.createElement('div');
        footer.id = 'sf-footer';
        const footLeft = document.createElement('span');
        const footRight = document.createElement('span');
        footer.append(footLeft, footRight);

        const dock = document.createElement('div');
        dock.id = 'sf-dock';
        dock.innerHTML = `
            <div class="sf-dock-top">
                <span id="sf-dock-chap">第1/1章，第1/1页</span>
                <button type="button" class="sf-dock-btn" id="sf-dock-dir">${ICONS.toc}<span>目录</span></button>
            </div>
            <input type="range" id="sf-prog" min="0" max="0" step="1" value="0">
        `;
        sheld.appendChild(dock);

        const fab = document.createElement('button');
        fab.id = 'sf-fab';
        fab.type = 'button';
        fab.title = '点按进入阅读 / 打开控制面板，可拖动';
        fab.innerHTML = ICONS.fabBook;
        document.body.appendChild(fab);

        /* ---- 底部抽屉：阅读控制台 ---- */
        const setDlg = document.createElement('dialog');
        setDlg.id = 'sf-settings';
        setDlg.className = 'sf-sheet';
        setDlg.innerHTML = `
            <div class="sf-handle"></div>
            <div class="sf-sheet-head">
                <h2>阅读控制台</h2>
                <div class="sf-head-actions">
                    <button type="button" class="sf-mode-pill" data-act="toggle-mode">进入阅读</button>
                    <button type="button" class="sf-x-btn" data-act="close" aria-label="关闭">${ICONS.close}</button>
                </div>
            </div>
            <div class="sf-tabs">
                <button type="button" class="sf-tab active" data-tab="color">色彩</button>
                <button type="button" class="sf-tab" data-tab="typo">排版</button>
                <button type="button" class="sf-tab" data-tab="bg">背景</button>
                <button type="button" class="sf-tab" data-tab="pref">偏好</button>
            </div>
            <div class="sf-pane active" data-pane="color">
                <div>
                    <div class="sf-sec-title">预设书纸</div>
                    <div class="sf-theme-grid">
                        ${THEMES.map((t, i) => `<button type="button" class="sf-theme-card" data-theme="${i}" style="--card-bg:${t.paper};--card-fg:${t.ink}" aria-pressed="false"><strong>Aa</strong><span>${t.name}</span></button>`).join('')}
                    </div>
                </div>
                <div>
                    <div class="sf-sec-title">自定义调色</div>
                    <div class="sf-color-row">
                        <label class="sf-color-chip"><span>纸张底色</span><input type="color" name="paper"></label>
                        <label class="sf-color-chip"><span>正文墨色</span><input type="color" name="ink"></label>
                    </div>
                </div>
            </div>
            <div class="sf-pane" data-pane="typo">
                <div class="sf-card-box">
                    <div class="sf-ctrl-row">
                        <span>字号</span>
                        <div class="sf-stepper">
                            <button type="button" data-step="fontSize" data-delta="-1" aria-label="减小字号">${ICONS.minus}</button>
                            <output data-out="fontSize"></output>
                            <button type="button" data-step="fontSize" data-delta="1" aria-label="增大字号">${ICONS.plus}</button>
                        </div>
                    </div>
                    <div class="sf-ctrl-row">
                        <span>行高</span>
                        <div class="sf-stepper">
                            <button type="button" data-step="lineHeight" data-delta="-0.1" aria-label="减小行高">${ICONS.minus}</button>
                            <output data-out="lineHeight"></output>
                            <button type="button" data-step="lineHeight" data-delta="0.1" aria-label="增大行高">${ICONS.plus}</button>
                        </div>
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>左右边距</span><output data-out="sideSpace"></output></div>
                        <input type="range" name="sideSpace" min="12" max="64" step="2">
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>顶部留白</span><output data-out="topSpace"></output></div>
                        <input type="range" name="topSpace" min="4" max="80" step="2">
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>底部留白</span><output data-out="bottomSpace"></output></div>
                        <input type="range" name="bottomSpace" min="10" max="72" step="2">
                    </div>
                    <div class="sf-slider-item">
                        <div class="sf-slider-head"><span>段落间距</span><output data-out="paraGap"></output></div>
                        <input type="range" name="paraGap" min="0" max="2" step="0.05">
                    </div>
                </div>
                <div>
                    <div class="sf-sec-title">翻页动效</div>
                    <div class="sf-flip-grid">
                        ${FLIPS.map(([m, l]) => `<button type="button" class="sf-flip-btn" data-flip="${m}" aria-pressed="false">${l}</button>`).join('')}
                    </div>
                </div>
                <button type="button" class="sf-ghost-btn" data-act="reset-typo">恢复默认排版</button>
            </div>
            <div class="sf-pane" data-pane="bg">
                <div class="sf-sec-title">本地高清背景（<span id="sf-bg-cnt">0</span> / ${MAX_BG}）</div>
                <div class="sf-bg-grid" id="sf-bg-grid"></div>
                <input type="file" name="bgFile" accept="image/png,image/jpeg,image/webp,image/avif" hidden>
                <p class="sf-note">点击已导入图片即可切换并同步界面配色，点右上角图标删除，点“色彩”里的预设纸色可切回纯色。</p>
            </div>
            <div class="sf-pane" data-pane="pref">
                <label class="sf-switch-row">
                    <span>隐藏悬浮球</span>
                    <input type="checkbox" name="hideFloat">
                </label>
                <p class="sf-note">隐藏悬浮球后，仍可点顶栏「扩展」面板、底栏魔棒菜单中的「墨卷阅读设置」或阅读页右上角图标打开控制台。</p>
                <p class="sf-note">操作提示：点页面顶部边缘唤出顶栏，点底部边缘唤出输入框与章节进度条，点右上角图标查看本楼层思维链与统计信息。</p>
            </div>
        `;
        document.body.appendChild(setDlg);

        /* ---- 右上角消息信息与思维链抽屉 ---- */
        const infoDlg = document.createElement('dialog');
        infoDlg.id = 'sf-info';
        infoDlg.className = 'sf-sheet';
        infoDlg.innerHTML = `
            <div class="sf-handle"></div>
            <div class="sf-sheet-head">
                <h2>消息信息与思维链</h2>
                <button type="button" class="sf-x-btn" data-close aria-label="关闭">${ICONS.close}</button>
            </div>
            <dl class="sf-meta-grid">
                <div class="sf-meta-card"><dt>耗时</dt><dd data-timer>暂无</dd></div>
                <div class="sf-meta-card"><dt>Token</dt><dd data-tokens>暂无</dd></div>
                <div class="sf-meta-card"><dt>版本</dt><dd data-swipe>1 / 1</dd></div>
            </dl>
            <div class="sf-reasoning-head"><span>思维链</span><small data-state></small></div>
            <div class="sf-reasoning-box" tabindex="0"></div>
            <div class="sf-info-btns">
                <button type="button" data-sw="left">${ICONS.prev}<span>上一版本</span></button>
                <button type="button" data-sw="right"><span>下一版本 / 换一条</span>${ICONS.next}</button>
                <button type="button" data-open-dir>${ICONS.toc}<span>章节目录</span></button>
                <button type="button" data-open-set>${ICONS.sliders}<span>阅读控制台</span></button>
            </div>
        `;
        document.body.appendChild(infoDlg);

        /* ---- 章节目录抽屉 ---- */
        const dirDlg = document.createElement('dialog');
        dirDlg.id = 'sf-dir';
        dirDlg.className = 'sf-sheet';
        dirDlg.innerHTML = `
            <div class="sf-handle"></div>
            <div class="sf-sheet-head">
                <h2>章节目录<small data-dir-total></small></h2>
                <button type="button" class="sf-x-btn" data-close aria-label="关闭">${ICONS.close}</button>
            </div>
            <button type="button" class="sf-ghost-btn" data-load-earlier>加载更早的消息</button>
            <div class="sf-dir-list"></div>
        `;
        document.body.appendChild(dirDlg);

        [setDlg, infoDlg, dirDlg].forEach(d => {
            d.addEventListener('click', e => {
                if (e.target === d) {
                    const r = d.getBoundingClientRect();
                    if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right) d.close();
                }
            });
        });

        /* ---- 顶底栏与软键盘锁高 ---- */
        const openDrawerList = () => [...document.querySelectorAll('#top-bar .drawer-content.openDrawer, #top-settings-holder .drawer-content.openDrawer, #rightNavHolder .drawer-content.openDrawer')];
        const hasOpenDrawer = () => openDrawerList().length > 0;
        const isTopOpen = () => document.body.classList.contains('sf-top-open');
        const isBotOpen = () => document.body.classList.contains('sf-bot-open');

        function lockSheldHeight(lock) {
            clearTimeout(unlockTimer);
            if (lock) {
                const h = lockedSheldH || sheld.clientHeight || window.innerHeight;
                if (h > 200) {
                    lockedSheldH = h;
                    sheld.style.setProperty('height', h + 'px', 'important');
                    sheld.style.setProperty('bottom', 'auto', 'important');
                }
            } else {
                sheld.style.removeProperty('height');
                sheld.style.removeProperty('bottom');
                lockedSheldH = 0;
            }
        }

        const FORM_STATIC_PROPS = [
            ['display', 'block'],
            ['visibility', 'visible'],
            ['opacity', '1'],
            ['position', 'fixed'],
            ['top', 'auto'],
            ['left', '0px'],
            ['right', '0px'],
            ['height', 'auto'],
            ['transform', 'none'],
            ['z-index', '95']
        ];
        const FORM_LOCK_KEYS = [...FORM_STATIC_PROPS.map(([k]) => k), 'bottom'];
        let savedFormInline = null;
        let lastFormBot = '';
        let lastDockBot = '';

        function lockFormInline(form) {
            if (!form) return;
            if (!savedFormInline) savedFormInline = saveInlineProps(form, FORM_LOCK_KEYS);
            for (const [k, v] of FORM_STATIC_PROPS) form.style.setProperty(k, v, 'important');
        }
        function clearFormInline() {
            const form = document.getElementById('form_sheld');
            if (form && savedFormInline) restoreInlineProps(form, savedFormInline);
            savedFormInline = null;
            lastFormBot = '';
            lastDockBot = '';
        }

        function syncBottomDockPos() {
            const form = document.getElementById('form_sheld');
            if (!isBotOpen() || !form) return;
            const vv = window.visualViewport;
            const ih = window.innerHeight || document.documentElement.clientHeight || 720;
            let gap = 0;
            if (vv && ih - vv.height > 100) {
                gap = Math.max(0, Math.round(ih - (vv.height + (vv.offsetTop || 0))));
            }
            const formBot = gap + 'px';
            if (lastFormBot !== formBot) {
                lastFormBot = formBot;
                form.style.setProperty('bottom', formBot, 'important');
            }
            const sendForm = document.getElementById('send_form');
            const qrBar = document.getElementById('qr--bar');
            let rawH = sendForm ? sendForm.getBoundingClientRect().height : (form.getBoundingClientRect().height || 52);
            if (qrBar && sendForm && !sendForm.contains(qrBar)) {
                rawH += qrBar.getBoundingClientRect().height;
            }
            const formH = Math.min(Math.max(44, Math.round(rawH || 52)), Math.round(ih * 0.48));
            const dockBot = (gap + formH) + 'px';
            if (lastDockBot !== dockBot) {
                lastDockBot = dockBot;
                dock.style.setProperty('top', 'auto', 'important');
                dock.style.setProperty('bottom', dockBot, 'important');
            }
        }

        function setTopBar(open) {
            const show = !!open;
            const was = isTopOpen();
            document.body.classList.toggle('sf-top-open', show);
            if (show) setBotBar(false);
            else if (was) lastBarCloseTime = Date.now();
        }

        function setBotBar(open) {
            const show = !!open;
            const was = isBotOpen();
            const form = document.getElementById('form_sheld');
            document.body.classList.toggle('sf-bot-open', show);
            if (show) {
                document.body.classList.remove('sf-top-open');
                lockSheldHeight(true);
                lockFormInline(form);
                syncBottomDockPos();
                requestAnimationFrame(syncBottomDockPos);
                setTimeout(syncBottomDockPos, 60);
            } else {
                if (was) lastBarCloseTime = Date.now();
                clearFormInline();
                if (form && form.contains(document.activeElement)) document.activeElement?.blur?.();
                dock.style.removeProperty('top');
                dock.style.removeProperty('bottom');
                clearTimeout(unlockTimer);
                unlockTimer = setTimeout(() => {
                    if (!isBotOpen() && !document.body.classList.contains('sf-kb-open')) {
                        lockSheldHeight(false);
                        if (enabled) layout();
                    }
                }, 220);
            }
        }

        function closeBars() {
            lastBarCloseTime = Date.now();
            const openDrawers = openDrawerList();
            if (openDrawers.length) {
                openDrawers.forEach(dc => dc.closest('.drawer')?.querySelector('.drawer-toggle')?.click());
            }
            setTopBar(false);
            setBotBar(false);
        }

        const formSheld = document.getElementById('form_sheld');
        if (formSheld && typeof ResizeObserver !== 'undefined') {
            new ResizeObserver(() => {
                if (enabled && isBotOpen()) syncBottomDockPos();
            }).observe(formSheld);
        }

        function updateVP() {
            vpRaf = 0;
            if (!enabled) return;
            const vv = window.visualViewport;
            const ih = window.innerHeight || document.documentElement.clientHeight || 0;
            const kbOpen = !!(vv && ih - vv.height > 100);
            document.body.classList.toggle('sf-kb-open', kbOpen);
            syncBottomDockPos();

            if (wasKbOpen && !kbOpen) {
                lastBarCloseTime = Date.now();
                if (!isBotOpen()) {
                    clearTimeout(unlockTimer);
                    unlockTimer = setTimeout(() => {
                        if (!isBotOpen() && !document.body.classList.contains('sf-kb-open')) {
                            lockSheldHeight(false);
                            if (enabled) layout();
                        }
                    }, 200);
                }
            }
            wasKbOpen = kbOpen;
        }
        const schedVP = () => { if (!vpRaf && enabled) vpRaf = requestAnimationFrame(updateVP); };

        /* ---- 零节点搬移原地分栏 + 闲时邻章预渲染 + 实况目标层翻页引擎（彻底消除观察器死循环与卡顿） ---- */
        const getViewport = (mes = active) => mes?.querySelector('.mes_block') || null;
        const getMesText = (mes = active) => mes?.querySelector('.mes_text') || null;
        const setText = (el, val) => { if (el && el.textContent !== val) el.textContent = val; };

        let preloadTimer = 0;
        let flowChecked = new WeakSet();
        let charCountCache = new WeakMap();
        const observedSizes = new WeakMap();
        const activeResizeObs = typeof ResizeObserver !== 'undefined'
            ? new ResizeObserver(entries => {
                if (!enabled || turning) return;
                let changed = false;
                for (const entry of entries) {
                    const nw = Math.round(entry.contentRect.width);
                    const nh = Math.round(entry.contentRect.height);
                    const prev = observedSizes.get(entry.target);
                    observedSizes.set(entry.target, [nw, nh]);
                    if (prev && (Math.abs(prev[0] - nw) > 1 || Math.abs(prev[1] - nh) > 1)) changed = true;
                }
                if (changed) schedule();
            })
            : null;

        function watchActiveSize() {
            if (!activeResizeObs) return;
            activeResizeObs.disconnect();
            if (!enabled || !active) return;
            const text = getMesText(active);
            if (!text) return;
            for (const el of [text, ...text.querySelectorAll('iframe')]) {
                const r = el.getBoundingClientRect();
                observedSizes.set(el, [Math.round(r.width), Math.round(r.height)]);
                activeResizeObs.observe(el);
            }
        }

        function countReadableChars(mes) {
            if (!mes) return 0;
            if (charCountCache.has(mes)) return charCountCache.get(mes);
            const text = getMesText(mes);
            if (!text) return 0;
            let raw = text.textContent || '';
            if (text.querySelector('style, script')) {
                const clone = text.cloneNode(true);
                clone.querySelectorAll('style, script').forEach(n => n.remove());
                raw = clone.textContent || '';
            }
            const cnt = raw.replace(/\s+/g, '').length;
            charCountCache.set(mes, cnt);
            return cnt;
        }

        function getExactColWidth(mes = active) {
            const rawW = mes ? mes.getBoundingClientRect().width : 0;
            return rawW > 40 ? Math.floor(rawW) : 0;
        }

        function applyColumnsTo(mes) {
            const v = getViewport(mes);
            const text = getMesText(mes);
            const colW = getExactColWidth(mes);
            if (v && text && colW > 0) {
                const colStr = `${colW}px`;
                if (v.style.getPropertyValue('--sf-vp-w') !== colStr) v.style.setProperty('--sf-vp-w', colStr);
                if (text.style.getPropertyValue('--sf-col-w') !== colStr) text.style.setProperty('--sf-col-w', colStr);
                if (!flowChecked.has(mes)) {
                    const vpH = v.clientHeight || 0;
                    if (vpH > 120) {
                        flowChecked.add(mes);
                        for (const el of text.querySelectorAll('div, section, article, blockquote')) {
                            if (el.classList.contains('sf-flow-wrap')) continue;
                            if (el.scrollHeight > vpH * 0.96 && window.getComputedStyle(el).display === 'block') {
                                el.classList.add('sf-flow-wrap');
                            }
                        }
                    }
                }
            }
            return colW;
        }

        function totalPagesOf(mes = active) {
            const v = getViewport(mes);
            const colW = getExactColWidth(mes) || v?.clientWidth || 0;
            if (!v || !colW) return 1;
            return Math.max(1, Math.ceil((v.scrollWidth + 32) / (colW + 40)));
        }

        function totalChaptersCount(list = messages()) {
            const ctxLen = window.SillyTavern?.getContext?.()?.chat?.length || 0;
            const maxFloor = list.reduce((mx, el) => Math.max(mx, (Number(el.getAttribute('mesid')) || 0) + 1), 0);
            return Math.max(1, list.length, ctxLen, maxFloor);
        }

        function formatDockProgress(mes, curPage = 0, list = messages()) {
            if (!mes) return '第0/0章，第0/0页';
            const totalChap = totalChaptersCount(list);
            const chapNum = Math.min(totalChap, (Number(mes.getAttribute('mesid')) || 0) + 1);
            const tp = totalPagesOf(mes);
            const p = Math.max(1, Math.min(tp, curPage + 1));
            return `第${chapNum}/${totalChap}章，第${p}/${tp}页`;
        }

        function schedulePreloadNeighbor() {
            clearTimeout(preloadTimer);
            if (!enabled || !active) return;
            preloadTimer = setTimeout(() => {
                if (!enabled || turning || !active) return;
                const list = messages();
                const idx = list.indexOf(active);
                const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
                for (const m of list) {
                    if (m === next) {
                        if (!m.classList.contains('sf-preload')) {
                            m.classList.add('sf-preload');
                            applyColumnsTo(m);
                        }
                    } else if (m.classList.contains('sf-preload')) {
                        m.classList.remove('sf-preload');
                    }
                }
            }, 320);
        }

        function updateHeaderFooter(list = messages()) {
            if (!active) {
                setText(heading, '墨卷阅读');
                setText(footLeft, '');
                setText(footRight, '');
                return;
            }
            const ctx = window.SillyTavern?.getContext?.();
            const ch = ctx?.characters?.[ctx.characterId];
            const cardName = ch?.name || ch?.data?.name || ctx?.name2 || active.getAttribute('ch_name') || '';
            const floor = active.getAttribute('mesid') || '0';
            setText(heading, `${floor} ${cardName}`.trim());

            const tp = totalPagesOf(active);
            const len = countReadableChars(active);
            setText(footLeft, len ? `${len.toLocaleString()} 字` : '');
            setText(footRight, `${page + 1} / ${tp}`);

            const idx = list.indexOf(active);
            const prog = dock.querySelector('#sf-prog');
            const chapTxt = dock.querySelector('#sf-dock-chap');
            const maxStr = String(Math.max(0, list.length - 1));
            if (prog.max !== maxStr) prog.max = maxStr;
            prog.disabled = list.length < 2;
            if (!seeking && idx >= 0) prog.value = String(idx);
            if (!seeking) setText(chapTxt, formatDockProgress(active, page, list));
        }

        function clearReadingMarks() {
            clearTimeout(preloadTimer);
            activeResizeObs?.disconnect();
            flowChecked = new WeakSet();
            chat.querySelectorAll('.sf-flow-wrap').forEach(el => el.classList.remove('sf-flow-wrap'));
            chat.querySelectorAll('.mes').forEach(el => {
                el.classList.remove('sf-active', 'sf-preload');
                const v = getViewport(el);
                const t = getMesText(el);
                if (v) {
                    v.style.removeProperty('--sf-vp-w');
                    v.scrollLeft = 0;
                }
                if (t) t.style.removeProperty('--sf-col-w');
            });
        }

        function layout() {
            if (!enabled) return;
            const list = messages();
            if (active) {
                const colW = applyColumnsTo(active);
                const v = getViewport(active);
                if (v && colW > 0) {
                    const tp = totalPagesOf(active);
                    page = Math.max(0, Math.min(page, tp - 1));
                    v.scrollLeft = page * (colW + 40);
                }
            }
            const i = list.indexOf(active);
            if (i >= 0) activeIndex = i;
            updateHeaderFooter(list);
            syncBottomDockPos();
        }

        function selectMessage(el, goLast = false) {
            if (active && active !== el) {
                active.classList.remove('sf-active');
                const oldV = getViewport(active);
                if (oldV) oldV.scrollLeft = 0;
            }
            active = el;
            page = 0;
            if (active) {
                active.classList.remove('sf-preload');
                active.classList.add('sf-active');
                layout();
                if (goLast) {
                    page = Math.max(0, totalPagesOf(active) - 1);
                    layout();
                }
                watchActiveSize();
                schedulePreloadNeighbor();
            } else {
                layout();
            }
        }

        function resetChatTransform() {
            chat.style.removeProperty('transform');
            chat.style.removeProperty('box-shadow');
            chat.style.removeProperty('z-index');
        }

        function cancelTurn() {
            if (!turning) return;
            const cur = turning;
            turning = null;
            cur.cancel?.();
            cur.layer?.remove();
            resetChatTransform();
            cur.rollback?.();
        }

        function sanitizeCloneTree(root, stripAllIds = false) {
            root.querySelectorAll('script').forEach(s => s.remove());
            for (const n of [root, ...root.querySelectorAll('*')]) {
                if (stripAllIds) {
                    n.removeAttribute('id');
                } else {
                    const id = n.getAttribute('id');
                    if (id && (id.startsWith('sf-') || id === 'show_more_messages')) n.removeAttribute('id');
                }
                for (const a of [...n.attributes]) {
                    if (a.name.startsWith('on')) n.removeAttribute(a.name);
                }
            }
        }

        function buildMediaSnapshot(origEl) {
            const r = origEl.getBoundingClientRect();
            const cs = window.getComputedStyle(origEl);
            const holder = document.createElement('div');
            holder.className = 'sf-media-snap';
            holder.style.display = cs.display === 'inline' ? 'inline-block' : cs.display;
            holder.style.width = `${Math.max(0, r.width)}px`;
            holder.style.height = `${Math.max(0, r.height)}px`;
            holder.style.margin = cs.margin;
            holder.style.borderRadius = cs.borderRadius;
            holder.style.border = cs.border;
            holder.style.verticalAlign = cs.verticalAlign;
            holder.style.overflow = 'hidden';
            holder.style.boxSizing = 'border-box';

            if (origEl.tagName === 'IFRAME') {
                try {
                    const doc = origEl.contentDocument;
                    if (doc && doc.body) {
                        const sr = holder.attachShadow({ mode: 'open' });
                        const docCs = doc.defaultView?.getComputedStyle(doc.documentElement);
                        const bodyCs = doc.defaultView?.getComputedStyle(doc.body);
                        const baseStyle = document.createElement('style');
                        baseStyle.textContent = `:host{contain:content;background:${bodyCs?.backgroundColor || docCs?.backgroundColor || 'transparent'};color:${bodyCs?.color || 'inherit'};font:${bodyCs?.font || 'inherit'};}`;
                        sr.appendChild(baseStyle);

                        doc.querySelectorAll('style, link[rel="stylesheet"]').forEach(st => {
                            sr.appendChild(st.cloneNode(true));
                        });

                        const wrap = document.createElement('div');
                        const sx = doc.documentElement.scrollLeft || doc.body.scrollLeft || 0;
                        const sy = doc.documentElement.scrollTop || doc.body.scrollTop || 0;
                        wrap.style.cssText = `width:100%;min-height:100%;margin:${bodyCs?.margin || '0'};padding:${bodyCs?.padding || '0'};box-sizing:border-box;transform:translate3d(${-sx}px,${-sy}px,0);`;
                        for (const ch of doc.body.childNodes) {
                            if (ch.nodeName === 'SCRIPT' || ch.nodeName === 'STYLE') continue;
                            wrap.appendChild(ch.cloneNode(true));
                        }
                        wrap.querySelectorAll('script, iframe').forEach(el => el.remove());
                        for (const n of wrap.querySelectorAll('*')) {
                            for (const a of [...n.attributes]) if (a.name.startsWith('on')) n.removeAttribute(a.name);
                        }
                        sr.appendChild(wrap);
                    }
                } catch {}
            } else if (origEl.tagName === 'CANVAS') {
                try {
                    const cv = document.createElement('canvas');
                    cv.width = origEl.width || Math.max(1, Math.round(r.width));
                    cv.height = origEl.height || Math.max(1, Math.round(r.height));
                    cv.style.cssText = 'width:100%;height:100%;display:block;';
                    cv.getContext('2d')?.drawImage(origEl, 0, 0);
                    holder.appendChild(cv);
                } catch {}
            }
            return holder;
        }

        function snapshot() {
            const srcVp = getViewport();
            if (!srcVp || !active) return null;
            const rect = chat.getBoundingClientRect();
            if (!rect.width || !rect.height) return null;

            const colW = getExactColWidth() || srcVp.clientWidth || 0;
            const offsetPx = page * (colW + 40);

            const layer = document.createElement('div');
            layer.className = 'sf-turn-layer';
            const leaf = document.createElement('div');
            leaf.className = 'sf-paper-leaf';
            const cloneChat = document.createElement('div');
            cloneChat.className = 'sf-chat-clone';

            const hClone = header.cloneNode(true);
            hClone.className = 'sf-header-clone';
            hClone.querySelector('#sf-heading')?.classList.add('sf-heading-clone');
            hClone.querySelector('#sf-info-btn')?.classList.add('sf-info-btn-clone');
            sanitizeCloneTree(hClone, true);

            const liveMedia = [...active.querySelectorAll('iframe, canvas, video, object, embed')];
            const mClone = active.cloneNode(true);
            const cloneMedia = [...mClone.querySelectorAll('iframe, canvas, video, object, embed')];
            cloneMedia.forEach((cNode, idx) => {
                const orig = liveMedia[idx];
                if (orig) cNode.replaceWith(buildMediaSnapshot(orig));
                else cNode.remove();
            });
            // 保留正文内部正则与前端卡片的 id，使内联 <style>#id 样式在翻页期间完全生效不闪烁
            sanitizeCloneTree(mClone, false);

            const cVp = mClone.querySelector('.mes_block');
            const cText = mClone.querySelector('.mes_block > .mes_text');
            if (cVp) cVp.scrollLeft = 0;
            if (cText && offsetPx > 0) {
                cText.style.setProperty('transform', `translate3d(${-Math.round(offsetPx)}px, 0, 0)`, 'important');
            }

            const fClone = footer.cloneNode(true);
            fClone.className = 'sf-footer-clone';
            sanitizeCloneTree(fClone, true);

            cloneChat.append(hClone, mClone, fClone);
            leaf.append(cloneChat);
            layer.append(leaf);
            sheld.appendChild(layer);
            return { layer, leaf };
        }

        function turn(dir, interactive = false) {
            if (!enabled || turning) return false;
            if (isTopOpen() || isBotOpen()) { closeBars(); return false; }

            const list = messages();
            const tp = totalPagesOf();
            const sameCh = page + dir >= 0 && page + dir < tp;
            const curIdx = list.indexOf(active);
            if (!sameCh && !list[curIdx + dir]) {
                if (!interactive) showToast(dir > 0 ? '已是最新一页' : '已是已加载的第一页');
                return false;
            }

            const original = { active, page };
            const mode = settings.flipMode;
            const noAnim = mode === 'none';
            const before = !noAnim ? snapshot() : null;

            // 真实 #chat 直接切换到目标页作为底层/入场实况层，动画结束零节点切换、零重绘闪烁
            if (sameCh) { page += dir; layout(); }
            else { const t = list[curIdx + dir]; if (t) selectMessage(t, dir < 0); }

            if (noAnim || !before) { before?.layer.remove(); return true; }

            let paint;
            const w = before.layer.clientWidth || chat.clientWidth || window.innerWidth;
            const h = before.layer.clientHeight || chat.clientHeight || window.innerHeight;

            if (mode === 'curl') {
                const mask = document.createElement('div');
                mask.className = 'sf-curl-mask';
                before.leaf.before(mask);
                mask.append(before.leaf);

                const fold = document.createElement('div');
                fold.className = 'sf-curl-fold';
                fold.innerHTML = '<div class="sf-curl-back-shadow"></div><div class="sf-curl-flap"></div><div class="sf-curl-shadow"></div>';
                before.layer.append(fold);
                const [backShadow, flap, castShadow] = fold.children;
                const maxFlap = Math.min(180, w * 0.34);

                paint = eased => {
                    const c = Math.max(0, Math.min(1, eased));
                    const x = w * (dir > 0 ? 1 - c : c);
                    const shift = dir > 0 ? x - w : x;
                    mask.style.transform = `translate3d(${shift.toFixed(2)}px,0,0)`;
                    before.leaf.style.transform = `translate3d(${(-shift).toFixed(2)}px,0,0)`;
                    const arch = Math.sin(Math.PI * c);
                    fold.style.opacity = c <= 0.002 || c >= 0.998 ? '0' : '1';
                    fold.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
                    const flapW = Math.max(2, Math.min(x, w - x, maxFlap * Math.pow(arch, 0.75)));
                    flap.style.transform = `scaleX(${(flapW / 100).toFixed(4)})`;
                    backShadow.style.transform = `translate3d(${(-flapW).toFixed(2)}px,0,0)`;
                    const shade = Math.min(1, arch * 1.35).toFixed(3);
                    backShadow.style.opacity = shade;
                    castShadow.style.opacity = shade;
                };
            } else {
                const vertical = mode === 'vertical';
                const dist = vertical ? h : w;
                const mv = a => vertical ? `translate3d(0,${a.toFixed(2)}px,0)` : `translate3d(${a.toFixed(2)}px,0,0)`;

                if (mode === 'cover') {
                    if (dir > 0) {
                        before.leaf.classList.add('sf-cover-leaf');
                        paint = e => {
                            const c = Math.max(0, Math.min(1, e));
                            before.leaf.style.transform = mv(-c * dist);
                        };
                    } else {
                        before.layer.classList.add('is-under');
                        chat.style.setProperty('z-index', '5', 'important');
                        chat.style.setProperty('box-shadow', '6px 0 24px rgba(0, 0, 0, 0.16)', 'important');
                        paint = e => {
                            const c = Math.max(0, Math.min(1, e));
                            chat.style.setProperty('transform', mv((c - 1) * dist), 'important');
                        };
                    }
                } else {
                    before.layer.classList.add('is-under');
                    chat.style.setProperty('z-index', '5', 'important');
                    paint = e => {
                        const c = Math.max(0, Math.min(1, e));
                        before.leaf.style.transform = mv(-dir * c * dist);
                        chat.style.setProperty('transform', mv(dir * (1 - c) * dist), 'important');
                    };
                }
            }

            let rafId = 0;
            const cleanup = () => {
                resetChatTransform();
                before.layer.remove();
                if (turning === cur) turning = null;
            };
            const cur = { layer: before.layer, cancel: () => cancelAnimationFrame(rafId) };
            turning = cur;
            const started = performance.now();
            const dur = mode === 'curl' ? 300 : 250;

            function render(now) {
                const t = Math.min(1, (now - started) / dur);
                paint(1 - Math.pow(1 - t, 3.2));
                if (t < 1) rafId = requestAnimationFrame(render);
                else cleanup();
            }

            if (interactive) {
                cur.rollback = () => {
                    if (original.active?.isConnected) {
                        selectMessage(original.active, false);
                        page = original.page;
                        layout();
                    }
                };
                cur.dragTo = paint;
                cur.finish = (from, commit) => {
                    const targetVal = commit ? 1 : 0;
                    const fDur = Math.max(110, Math.round(120 + 140 * Math.abs(targetVal - from)));
                    const begin = performance.now();
                    const step = now => {
                        const t = Math.min(1, (now - begin) / fDur);
                        paint(from + (targetVal - from) * (1 - Math.pow(1 - t, 3)));
                        if (t < 1) rafId = requestAnimationFrame(step);
                        else {
                            if (!commit) cur.rollback?.();
                            cur.rollback = null;
                            cleanup();
                        }
                    };
                    rafId = requestAnimationFrame(step);
                };
                paint(0);
            } else {
                render(started);
            }
            return true;
        }

        function sync() {
            frame = 0;
            if (!enabled) return;
            if (chat.firstElementChild !== header) chat.prepend(header);
            if (chat.lastElementChild !== footer) chat.append(footer);
            const list = messages();
            if (!list.length) { active = null; updateHeaderFooter(); return; }
            if (!active || !list.includes(active)) {
                cancelTurn();
                selectMessage(list[Math.min(activeIndex, list.length - 1)] || list[list.length - 1]);
            } else {
                active.classList.remove('sf-preload');
                active.classList.add('sf-active');
                layout();
            }
        }
        const schedule = () => { if (enabled && !frame) frame = requestAnimationFrame(sync); };

        function setEnabled(val) {
            cancelTurn();
            enabled = !!val;
            document.documentElement.classList.toggle('sf-lock', enabled);
            document.body.classList.toggle('sf-reading', enabled);
            if (enabled) {
                lockSheldHeight(false);
                setTopBar(false);
                setBotBar(false);
                syncStatusBarColor(true);
                const list = messages();
                if (!active || !list.includes(active)) activeIndex = Math.max(0, list.length - 1);
                sync();
                requestAnimationFrame(layout);
            } else {
                lockSheldHeight(false);
                if (infoDlg.open) infoDlg.close();
                if (dirDlg.open) dirDlg.close();
                document.body.classList.remove('sf-top-open', 'sf-bot-open', 'sf-kb-open');
                clearFormInline();
                dock.style.removeProperty('top');
                dock.style.removeProperty('bottom');
                header.remove();
                footer.remove();
                resetChatTransform();
                clearReadingMarks();
                syncStatusBarColor(false);
            }
            syncSettingsUI();
            positionFab();
        }

        /* ---- 外观与设置控制 ---- */
        function applyAppearance() {
            const rootStyle = document.documentElement.style;
            const selBg = backgrounds.find(b => b.id === settings.backgroundId);
            const useImg = !!(selBg && settings.backgroundEnabled);
            currentBaseBg = useImg ? (selBg.avgColor || settings.paper) : settings.paper;

            const pal = derivePalette(currentBaseBg, settings.ink);
            rootStyle.setProperty('--sf-paper', settings.paper);
            rootStyle.setProperty('--sf-ink', settings.ink);
            rootStyle.setProperty('--sf-ui-bg', pal.uiBg);
            rootStyle.setProperty('--sf-ui-fg', pal.uiFg);
            rootStyle.setProperty('--sf-ui-muted', pal.uiMuted);
            rootStyle.setProperty('--sf-ui-card', pal.uiCard);
            rootStyle.setProperty('--sf-accent', pal.accent);
            rootStyle.setProperty('--sf-accent-fg', pal.accentFg);
            rootStyle.setProperty('--sf-accent-soft', pal.accentSoft);
            rootStyle.setProperty('--sf-border', pal.border);
            rootStyle.setProperty('--sf-border-strong', pal.borderStrong);
            rootStyle.setProperty('--sf-font-size', settings.fontSize + 'px');
            rootStyle.setProperty('--sf-line-height', String(settings.lineHeight));
            rootStyle.setProperty('--sf-para-gap', settings.paraGap + 'em');
            rootStyle.setProperty('--sf-side-space', settings.sideSpace + 'px');
            rootStyle.setProperty('--sf-top-space', settings.topSpace + 'px');
            rootStyle.setProperty('--sf-bottom-space', settings.bottomSpace + 'px');

            if (useImg) rootStyle.setProperty('--sf-bg-img', `url("${selBg.url}")`);
            else rootStyle.removeProperty('--sf-bg-img');

            fab.hidden = !!settings.hideFloat;
            if (enabled) syncStatusBarColor(true);
            syncSettingsUI();
            if (enabled) layout();
        }

        function syncSettingsUI() {
            const pill = setDlg.querySelector('[data-act="toggle-mode"]');
            setText(pill, enabled ? '退出阅读' : '进入阅读');
            pill.classList.toggle('is-exit', enabled);

            setDlg.querySelector('[name="paper"]').value = rgbToHex(...hexToRgb(settings.paper));
            setDlg.querySelector('[name="ink"]').value = rgbToHex(...hexToRgb(settings.ink));
            setDlg.querySelector('[name="hideFloat"]').checked = !!settings.hideFloat;
            setDlg.querySelector('[data-out="fontSize"]').textContent = settings.fontSize + 'px';
            setDlg.querySelector('[data-out="lineHeight"]').textContent = settings.lineHeight.toFixed(1);
            setDlg.querySelector('[data-out="sideSpace"]').textContent = settings.sideSpace + 'px';
            setDlg.querySelector('[data-out="topSpace"]').textContent = settings.topSpace + 'px';
            setDlg.querySelector('[data-out="bottomSpace"]').textContent = settings.bottomSpace + 'px';
            setDlg.querySelector('[data-out="paraGap"]').textContent = settings.paraGap.toFixed(2) + 'em';

            ['sideSpace', 'topSpace', 'bottomSpace', 'paraGap'].forEach(k => {
                setDlg.querySelector(`[name="${k}"]`).value = String(settings[k]);
            });
            setDlg.querySelectorAll('[data-theme]').forEach(btn => {
                const t = THEMES[Number(btn.dataset.theme)];
                btn.setAttribute('aria-pressed', String(!settings.backgroundEnabled && t.paper === settings.paper && t.ink === settings.ink));
            });
            setDlg.querySelectorAll('[data-flip]').forEach(btn => {
                btn.setAttribute('aria-pressed', String(btn.dataset.flip === settings.flipMode));
            });
        }

        function renderBgGrid() {
            const grid = setDlg.querySelector('#sf-bg-grid');
            setDlg.querySelector('#sf-bg-cnt').textContent = String(backgrounds.length);
            grid.replaceChildren();

            backgrounds.forEach(item => {
                const tile = document.createElement('div');
                tile.className = 'sf-bg-tile';
                tile.setAttribute('role', 'button');
                tile.style.backgroundImage = `url("${item.url}")`;
                tile.setAttribute('aria-pressed', String(settings.backgroundEnabled && settings.backgroundId === item.id));
                tile.addEventListener('click', () => {
                    settings.backgroundId = item.id;
                    settings.backgroundEnabled = true;
                    saveSettings(); applyAppearance(); renderBgGrid();
                });

                const del = document.createElement('button');
                del.type = 'button';
                del.className = 'sf-bg-del';
                del.setAttribute('aria-label', '删除背景');
                del.innerHTML = ICONS.close;
                del.addEventListener('click', async e => {
                    e.stopPropagation();
                    if (bgBusy) return;
                    bgBusy = true;
                    try {
                        const remain = backgrounds.filter(b => b !== item);
                        await dbPut('backgrounds', remain.map(({ id, name, blob, avgColor }) => ({ id, name, blob, avgColor })));
                        URL.revokeObjectURL(item.url);
                        backgrounds = remain;
                        if (settings.backgroundId === item.id) {
                            settings.backgroundId = remain[0]?.id || null;
                            settings.backgroundEnabled = false;
                        }
                        saveSettings(); applyAppearance(); renderBgGrid();
                    } finally { bgBusy = false; }
                });
                tile.append(del);
                grid.append(tile);
            });

            if (backgrounds.length < MAX_BG) {
                const add = document.createElement('button');
                add.type = 'button';
                add.className = 'sf-bg-add';
                add.disabled = bgBusy;
                add.innerHTML = `${ICONS.imagePlus}<span>导入图片</span>`;
                add.addEventListener('click', () => setDlg.querySelector('[name="bgFile"]').click());
                grid.append(add);
            }
        }

        function openSettings() {
            if (!setDlg.isConnected) document.body.appendChild(setDlg);
            syncSettingsUI();
            renderBgGrid();
            try {
                if (!setDlg.open) setDlg.showModal();
            } catch {
                try { setDlg.show(); } catch {}
            }
        }

        setDlg.addEventListener('click', e => {
            const tabBtn = e.target.closest('.sf-tab');
            if (tabBtn) {
                const k = tabBtn.dataset.tab;
                setDlg.querySelectorAll('.sf-tab').forEach(b => b.classList.toggle('active', b === tabBtn));
                setDlg.querySelectorAll('.sf-pane').forEach(p => p.classList.toggle('active', p.dataset.pane === k));
                return;
            }
            const themeBtn = e.target.closest('[data-theme]');
            if (themeBtn) {
                const t = THEMES[Number(themeBtn.dataset.theme)];
                settings.paper = t.paper; settings.ink = t.ink; settings.backgroundEnabled = false;
                saveSettings(); applyAppearance(); renderBgGrid();
                return;
            }
            const stepBtn = e.target.closest('[data-step]');
            if (stepBtn) {
                const k = stepBtn.dataset.step, d = Number(stepBtn.dataset.delta);
                if (k === 'fontSize') settings.fontSize = Math.min(32, Math.max(12, settings.fontSize + d));
                else if (k === 'lineHeight') settings.lineHeight = Math.min(2.6, Math.max(1.3, +(settings.lineHeight + d).toFixed(1)));
                saveSettings(); applyAppearance();
                return;
            }
            const flipBtn = e.target.closest('[data-flip]');
            if (flipBtn) { settings.flipMode = flipBtn.dataset.flip; saveSettings(); applyAppearance(); return; }

            const act = e.target.closest('[data-act]')?.dataset.act;
            if (act === 'close') setDlg.close();
            else if (act === 'toggle-mode') { setDlg.close(); setEnabled(!enabled); }
            else if (act === 'reset-typo') {
                ['fontSize', 'lineHeight', 'paraGap', 'sideSpace', 'topSpace', 'bottomSpace'].forEach(k => settings[k] = DEFAULTS[k]);
                saveSettings(); applyAppearance(); showToast('已恢复默认排版');
            }
        });

        ['paper', 'ink'].forEach(k => {
            setDlg.querySelector(`[name="${k}"]`).addEventListener('input', e => {
                settings[k] = e.target.value;
                if (k === 'paper') settings.backgroundEnabled = false;
                saveSettings(); applyAppearance();
                if (k === 'paper') renderBgGrid();
            });
        });
        ['sideSpace', 'topSpace', 'bottomSpace', 'paraGap'].forEach(k => {
            setDlg.querySelector(`[name="${k}"]`).addEventListener('input', e => {
                settings[k] = Number(e.target.value); saveSettings(); applyAppearance();
            });
        });
        setDlg.querySelector('[name="hideFloat"]').addEventListener('change', e => {
            settings.hideFloat = e.target.checked; saveSettings(); applyAppearance();
        });
        setDlg.querySelector('[name="bgFile"]').addEventListener('change', async e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file || bgBusy) return;
            if (backgrounds.length >= MAX_BG) return showToast('最多保存 6 张背景图片');
            if (file.size > 15 * 1024 * 1024) return showToast('请选择 15MB 以内的图片');
            bgBusy = true; renderBgGrid();
            try {
                const id = crypto?.randomUUID?.() || String(Date.now());
                const item = await prepareImage({ id, name: file.name, blob: file });
                const next = [...backgrounds, item];
                await dbPut('backgrounds', next.map(({ id: i, name: n, blob: b, avgColor: ac }) => ({ id: i, name: n, blob: b, avgColor: ac })));
                backgrounds = next;
                settings.backgroundId = item.id;
                settings.backgroundEnabled = true;
                saveSettings(); applyAppearance();
            } catch (err) {
                showToast(err.message || '图片导入失败');
            } finally {
                bgBusy = false; renderBgGrid();
            }
        });

        /* ---- 右上角消息信息与思维链抽屉 ---- */
        function refreshInfo() {
            if (!infoDlg.open || !enabled || !infoMessage?.isConnected) { try { infoDlg.close(); } catch {} return; }
            const mesId = Number(infoMessage.getAttribute('mesid'));
            const msg = window.SillyTavern?.getContext?.()?.chat?.[mesId];

            let tStr = infoMessage.querySelector('.mes_timer')?.textContent?.trim();
            if (!tStr && msg?.gen_started && msg?.gen_finished) {
                const ms = new Date(msg.gen_finished) - new Date(msg.gen_started);
                if (Number.isFinite(ms) && ms >= 0) tStr = `${(ms / 1000).toFixed(1)}s`;
            }
            setText(infoDlg.querySelector('[data-timer]'), tStr || '暂无');

            const tok = infoMessage.querySelector('.tokenCounterDisplay')?.textContent?.trim()
                || (msg?.extra?.token_count != null ? String(msg.extra.token_count) : '');
            setText(infoDlg.querySelector('[data-tokens]'), tok || '暂无');

            const swIdx = msg?.swipe_id ?? 0;
            const swTot = Math.max(1, msg?.swipes?.length || 1);
            setText(infoDlg.querySelector('[data-swipe]'), `${swIdx + 1} / ${swTot}`);

            const thinking = infoMessage.dataset.reasoningState === 'thinking';
            setText(infoDlg.querySelector('[data-state]'), thinking ? '思考中…' : '');

            const reasoning = infoMessage.querySelector('.mes_reasoning')?.textContent?.trim() || msg?.extra?.reasoning || '';
            const box = infoDlg.querySelector('.sf-reasoning-box');
            const follow = box.scrollHeight - box.clientHeight - box.scrollTop < 32;
            const txt = String(reasoning || (thinking ? '等待思维链输出…' : '此楼层暂无思维链内容。'));
            if (box.textContent !== txt) box.textContent = txt;
            if (follow) box.scrollTop = box.scrollHeight;

            infoDlg.querySelector('[data-sw="left"]').disabled = !infoMessage.querySelector('.swipe_left') || swIdx <= 0;
            infoDlg.querySelector('[data-sw="right"]').disabled = !infoMessage.querySelector('.swipe_right');
        }

        infoBtn.addEventListener('click', e => {
            e.stopPropagation();
            if (!active) return;
            cancelTurn();
            infoMessage = active;
            if (!infoDlg.open) infoDlg.showModal();
            infoDlg.querySelector('.sf-reasoning-box').scrollTop = 0;
            refreshInfo();
            clearInterval(infoTimer);
            infoTimer = setInterval(refreshInfo, 250);
        });
        infoDlg.querySelector('[data-close]').addEventListener('click', () => infoDlg.close());
        infoDlg.addEventListener('close', () => { clearInterval(infoTimer); infoTimer = null; infoMessage = null; });
        infoDlg.addEventListener('click', e => {
            const sw = e.target.closest('[data-sw]');
            if (sw && infoMessage) {
                const native = infoMessage.querySelector('.swipe_' + sw.dataset.sw);
                if (native) { infoDlg.close(); cancelTurn(); page = 0; native.click(); schedule(); }
                return;
            }
            if (e.target.closest('[data-open-dir]')) { infoDlg.close(); openDirectory(); return; }
            if (e.target.closest('[data-open-set]')) { infoDlg.close(); openSettings(); }
        });

        /* ---- 目录抽屉 ---- */
        function updateLoadBtn() {
            const native = chat.querySelector('#show_more_messages');
            const btn = dirDlg.querySelector('[data-load-earlier]');
            btn.disabled = loadingEarlier || !native || native.matches(':disabled,[aria-disabled="true"],.disabled');
            btn.textContent = loadingEarlier ? '正在加载…' : native ? '加载更早的消息' : '已全部加载';
        }
        function renderDirectory() {
            const list = messages();
            dirDlg.querySelector('[data-dir-total]').textContent = `共 ${totalChaptersCount(list)} 章`;
            const box = dirDlg.querySelector('.sf-dir-list');
            box.replaceChildren(...list.map(mes => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'sf-dir-item';
                const chapNum = (Number(mes.getAttribute('mesid')) || 0) + 1;
                const st = document.createElement('strong');
                st.textContent = `第 ${chapNum} 章 · ${mes.getAttribute('ch_name') || mes.querySelector('.name_text')?.textContent || '消息'}`;
                const sp = document.createElement('span');
                sp.textContent = (getMesText(mes)?.textContent || '暂无正文').replace(/\s+/g, ' ').trim().slice(0, 68);
                btn.append(st, sp);
                if (mes === active && enabled) btn.setAttribute('aria-current', 'page');
                btn.addEventListener('click', () => {
                    dirDlg.close();
                    if (!mes.isConnected) return;
                    if (!enabled) setEnabled(true);
                    closeBars();
                    selectMessage(mes, false);
                });
                return btn;
            }));
            dirSig = list.map(m => m.getAttribute('mesid')).join(',');
            updateLoadBtn();
        }
        function openDirectory() {
            cancelTurn();
            renderDirectory();
            if (!dirDlg.open) dirDlg.showModal();
            dirDlg.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
        }
        dirDlg.querySelector('[data-close]').addEventListener('click', () => dirDlg.close());
        dirDlg.querySelector('[data-load-earlier]').addEventListener('click', () => {
            const native = chat.querySelector('#show_more_messages');
            if (loadingEarlier || !native) return;
            loadingEarlier = true; updateLoadBtn();
            native.click();
            setTimeout(() => { loadingEarlier = false; renderDirectory(); schedule(); }, 1000);
        });

        /* ---- 悬浮球拖拽与点击 ---- */
        function positionFab() {
            const vw = window.innerWidth || 375, vh = window.innerHeight || 720;
            const minX = 8, maxX = Math.max(minX, vw - 54);
            const minY = 56, maxY = Math.max(minY, vh - 80);
            const x = Number.isFinite(settings.floatX) ? Math.max(0, Math.min(1, settings.floatX)) : 1;
            const y = Number.isFinite(settings.floatY) ? Math.max(0, Math.min(1, settings.floatY)) : 0.56;
            fab.style.setProperty('left', Math.round(minX + (maxX - minX) * x) + 'px', 'important');
            fab.style.setProperty('top', Math.round(minY + (maxY - minY) * y) + 'px', 'important');
        }
        (() => {
            let sx = 0, sy = 0, ox = 0, oy = 0, moved = false, down = false, dragEndAt = 0;

            fab.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
            fab.addEventListener('pointerdown', e => {
                if (!e.isPrimary) return;
                e.stopPropagation();
                down = true; moved = false;
                sx = e.clientX; sy = e.clientY;
                const r = fab.getBoundingClientRect();
                ox = r.left; oy = r.top;
            });
            fab.addEventListener('pointermove', e => {
                if (!down || !e.isPrimary) return;
                e.stopPropagation();
                const dx = e.clientX - sx, dy = e.clientY - sy;
                if (!moved && Math.hypot(dx, dy) > 14) {
                    moved = true;
                    try { fab.setPointerCapture(e.pointerId); } catch {}
                }
                if (moved) {
                    const vw = window.innerWidth || 375, vh = window.innerHeight || 720;
                    const minX = 8, maxX = Math.max(minX, vw - 54);
                    const minY = 56, maxY = Math.max(minY, vh - 80);
                    const nx = Math.max(minX, Math.min(maxX, ox + dx));
                    const ny = Math.max(minY, Math.min(maxY, oy + dy));
                    settings.floatX = (nx - minX) / Math.max(1, maxX - minX);
                    settings.floatY = (ny - minY) / Math.max(1, maxY - minY);
                    fab.style.setProperty('left', Math.round(nx) + 'px', 'important');
                    fab.style.setProperty('top', Math.round(ny) + 'px', 'important');
                }
            });
            const finishFab = e => {
                if (!down) return;
                down = false;
                if (moved) {
                    dragEndAt = Date.now();
                    try { fab.releasePointerCapture(e.pointerId); } catch {}
                    saveSettings();
                }
            };
            fab.addEventListener('pointerup', finishFab);
            fab.addEventListener('pointercancel', finishFab);
            fab.addEventListener('click', e => {
                e.stopPropagation();
                if (Date.now() - dragEndAt < 280) return;
                if (!enabled) setEnabled(true);
                else {
                    if (isTopOpen() || isBotOpen()) closeBars();
                    openSettings();
                }
            });
        })();

        const extBox = document.createElement('div');
        extBox.id = 'sf-ext-container';
        const extBtn = document.createElement('button');
        extBtn.id = 'sf-ext-btn';
        extBtn.type = 'button';
        extBtn.className = 'menu_button';
        extBtn.innerHTML = `${ICONS.fabBook}<span>墨卷 · 小说阅读器（打开控制台）</span>`;
        extBtn.addEventListener('click', openSettings);
        extBox.appendChild(extBtn);

        const wandEntry = document.createElement('div');
        wandEntry.id = 'sf-wand-entry';
        wandEntry.className = 'list-group-item flex-container flexGap5';
        wandEntry.innerHTML = `<div class="extensionsMenuExtensionButton" style="display:inline-flex;align-items:center;justify-content:center;">${ICONS.fabBook}</div><span>墨卷阅读设置</span>`;
        wandEntry.addEventListener('click', openSettings);

        const mountEntries = () => {
            if (extBox.isConnected && wandEntry.isConnected) return;
            if (!extBox.isConnected) document.querySelector('#extensions_settings')?.appendChild(extBox);
            if (!wandEntry.isConnected) document.querySelector('#extensionsMenu')?.appendChild(wandEntry);
        };
        mountEntries();
        new MutationObserver(mountEntries).observe(document.body, { childList: true, subtree: true });

        /* ---- 底部进度坞事件（仅保留目录按钮与精简章节进度文本） ---- */
        const prog = dock.querySelector('#sf-prog');
        prog.addEventListener('input', () => {
            seeking = true;
            const list = messages();
            const t = list[Number(prog.value)];
            if (t) setText(dock.querySelector('#sf-dock-chap'), formatDockProgress(t, t === active ? page : 0, list));
        });
        prog.addEventListener('change', () => {
            seeking = false; cancelTurn();
            const t = messages()[Number(prog.value)];
            if (t) selectMessage(t, false);
        });
        dock.querySelector('#sf-dock-dir').addEventListener('click', () => { setBotBar(false); openDirectory(); });

        /* ---- 触摸拖拽与点击分区 ---- */
        const INTERACTIVE = 'a,button,input,textarea,select,summary,label,video,audio,iframe,[role="button"],[onclick],[contenteditable="true"]';
        let drag = null, suppressTapUntil = 0;

        chat.addEventListener('touchstart', e => { if (enabled && !e.target.closest(INTERACTIVE)) e.stopPropagation(); }, { passive: true });
        chat.addEventListener('touchend', e => { if (enabled && !e.target.closest(INTERACTIVE)) e.stopPropagation(); }, { passive: true });
        chat.addEventListener('touchmove', e => {
            if (!enabled) return;
            e.stopPropagation();
            if (drag?.dir && e.cancelable) e.preventDefault();
        }, { passive: false });

        chat.addEventListener('pointerdown', e => {
            if (!enabled || turning || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
            if (isTopOpen() || isBotOpen() || Date.now() - lastBarCloseTime < 60) return;
            if (e.target.closest(INTERACTIVE) || e.target.closest('#sf-info-btn')) return;
            const rect = chat.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            drag = {
                id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX,
                lastTime: performance.now(), velocity: 0,
                width: Math.max(200, rect.width * 0.82), val: 0, dir: 0,
                noAnim: settings.flipMode === 'none'
            };
        });

        chat.addEventListener('pointermove', e => {
            if (!drag || drag.id !== e.pointerId) return;
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (!drag.dir) {
                if (Math.abs(dy) > Math.abs(dx) * 1.8 && Math.abs(dy) > 22) { drag = null; return; }
                if (Math.abs(dx) < 10) return;
                drag.dir = dx < 0 ? 1 : -1;
                window.getSelection?.()?.removeAllRanges();
                if (!drag.noAnim) {
                    if (!turn(drag.dir, true) || !turning?.dragTo) { drag = null; return; }
                }
                try { chat.setPointerCapture(e.pointerId); } catch {}
            }
            const now = performance.now(), dt = now - drag.lastTime;
            if (dt > 4) {
                drag.velocity = -(e.clientX - drag.lastX) * drag.dir / dt;
                drag.lastX = e.clientX; drag.lastTime = now;
            }
            drag.val = Math.max(0, Math.min(1, -dx * drag.dir / drag.width));
            turning?.dragTo?.(drag.val);
            if (e.cancelable) e.preventDefault();
        });

        function endDrag(e) {
            if (!drag || drag.id !== e.pointerId) return;
            if (drag.dir) {
                suppressTapUntil = performance.now() + 90;
                const flick = performance.now() - drag.lastTime < 90 && drag.velocity >= 0.3 && drag.val >= 0.04;
                const commit = e.type === 'pointerup' && (drag.val >= 0.18 || flick);
                if (drag.noAnim) { if (commit) turn(drag.dir, false); }
                else turning?.finish?.(drag.val, commit);
            }
            drag = null;
        }
        chat.addEventListener('pointerup', endDrag);
        chat.addEventListener('pointercancel', endDrag);

        chat.addEventListener('click', e => {
            if (!enabled || performance.now() < suppressTapUntil || e.target.closest('#sf-info-btn')) return;
            if (e.target.closest(INTERACTIVE) || window.getSelection?.()?.toString()) {
                if (e.target.closest('summary, details')) setTimeout(() => enabled && layout(), 50);
                return;
            }
            if (isTopOpen() || isBotOpen()) { closeBars(); return; }
            if (Date.now() - lastBarCloseTime < 60) return;

            const rect = chat.getBoundingClientRect();
            const py = e.clientY - rect.top;
            const rx = (e.clientX - rect.left) / rect.width;
            const topZone = Math.max(76, rect.height * 0.10);
            const botZone = Math.max(82, rect.height * 0.10);
            if (py <= topZone) setTopBar(true);
            else if (py >= rect.height - botZone) setBotBar(true);
            else if (rx < 0.32) turn(-1);
            else if (rx > 0.68) turn(1);
            else openSettings();
        });

        document.addEventListener('click', e => {
            if (!enabled) return;
            if (e.target?.closest?.('#send_but')) {
                const ta = document.getElementById('send_textarea');
                if (ta && ta.value.trim()) {
                    setBotBar(false);
                    setTimeout(() => {
                        const list = messages();
                        if (list.length) selectMessage(list[list.length - 1], false);
                    }, 150);
                }
            }
        }, true);

        document.addEventListener('keydown', e => {
            if (!enabled || document.querySelector('dialog.sf-sheet[open]')) return;
            if (e.target.closest('input,textarea,select,[contenteditable="true"],dialog,.popup') || e.ctrlKey || e.altKey || e.metaKey) return;
            if (e.key === 'Escape') {
                if (isTopOpen() || isBotOpen()) closeBars();
                else setEnabled(false);
                return;
            }
            if (isTopOpen() || isBotOpen() || hasOpenDrawer()) return;
            if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turn(-1); }
            else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); turn(1); }
        });

        /* ---- 监听 DOM 与酒馆事件（忽略页眉页脚自身更新，杜绝观察器死循环） ---- */
        new MutationObserver(mutations => {
            let hasContentChange = false;
            for (const m of mutations) {
                const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
                if (!t || header.contains(t) || footer.contains(t)) continue;
                hasContentChange = true;
                const mes = t.closest?.('.mes[mesid]');
                if (mes) {
                    charCountCache.delete(mes);
                    flowChecked.delete(mes);
                }
            }
            if (!hasContentChange) return;
            if (dirDlg.open) {
                const sig = messages().map(m => m.getAttribute('mesid')).join(',');
                if (sig !== dirSig) renderDirectory();
                else updateLoadBtn();
            }
            if (enabled && !turning && !document.body.classList.contains('sf-kb-open')) schedule();
        }).observe(chat, { childList: true, subtree: true, characterData: true });

        window.addEventListener('resize', () => { positionFab(); schedVP(); if (enabled && !isBotOpen() && !lockedSheldH) { cancelTurn(); schedule(); } }, { passive: true });
        window.visualViewport?.addEventListener('resize', () => { positionFab(); schedVP(); }, { passive: true });
        window.visualViewport?.addEventListener('scroll', () => { positionFab(); schedVP(); }, { passive: true });

        const ctx = window.SillyTavern?.getContext?.();
        const es = ctx?.eventSource, et = ctx?.eventTypes;
        if (es && et) {
            if (et.CHAT_CHANGED) es.on(et.CHAT_CHANGED, () => {
                if (infoDlg.open) infoDlg.close();
                if (dirDlg.open) dirDlg.close();
                cancelTurn();
                clearReadingMarks();
                active = null; page = 0;
                activeIndex = Math.max(0, messages().length - 1);
                if (enabled) schedule();
            });
            if (et.MESSAGE_SWIPED) es.on(et.MESSAGE_SWIPED, id => {
                if (enabled && active && Number(active.getAttribute('mesid')) === Number(id)) {
                    cancelTurn(); page = 0; schedule();
                }
            });
            ['MESSAGE_UPDATED', 'MESSAGE_RECEIVED', 'GENERATION_ENDED'].forEach(ev => {
                if (et[ev]) es.on(et[ev], () => { if (enabled) schedule(); });
            });
        }

        applyAppearance();
        positionFab();
        renderBgGrid();

        dbGet('backgrounds').then(async saved => {
            if (!Array.isArray(saved) || !saved.length) return;
            for (const item of saved.slice(0, MAX_BG)) {
                try { backgrounds.push(await prepareImage(item)); } catch {}
            }
            applyAppearance();
            renderBgGrid();
        }).catch(() => {});
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
})();
