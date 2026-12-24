(() => {
    'use strict';

    /* =====================================================================
       CẤU HÌNH GIAO DIỆN TIMEMARK
       Toàn bộ số đo lấy từ ảnh mẫu rộng 375px (khung 9:16), tính theo đơn vị
       "ref" rồi nhân hệ số s = chiều rộng khung / 375. Mọi vị trí neo từ ĐÁY
       khung nên khung 3:4 hay 9:16 đều giữ đúng bố cục.
       ===================================================================== */
    const REF_W = 375;

    const COLOR_YELLOW = '#F2A516';
    const COLOR_WHITE = '#FFFFFF';

    // Font giờ: Barlow Condensed, weight 600, cỡ 36px theo khung tham chiếu 375px.
    const TIME_FONT = { css: '"Barlow Condensed"', weight: 600 };
    const TIME_FONT_SIZE = 36;

    // Ngày + địa chỉ trong Timemark là Roboto Condensed
    const FONT_TEXT = '"Roboto Condensed", "Arial Narrow", "Roboto", sans-serif';
    // Logo Timemark: chữ đậm bình thường
    const FONT_LOGO = '"Roboto", "Segoe UI", Arial, sans-serif';

    // Chuỗi chuẩn để tự canh cỡ chữ cho khớp ảnh mẫu (đo trên ảnh mẫu)
    const REF_DATE_TEXT = '04 Tháng 2, 2026';
    const REF_DATE_W = 81;
    const REF_ADDR_TEXT = 'Hoà Hưng, 47a Đường Hòa Hưng, P.Hòa Hưng, TP.Hồ';
    const REF_ADDR_W = 250;

    const L = {
        left: 14,            // lề trái
        rightMargin: 6,      // lề phải của logo

        // Giờ. Khối giờ có CHIỀU RỘNG CỐ ĐỊNH để thanh vàng không xê dịch
        timeCap: 32,         // chiều cao chữ số
        timeW: 64,           // chiều rộng khối giờ
        timeBase: 52,        // đường chân chữ, tính từ đáy

        // Thanh vàng ngăn cách
        barX: 89,
        barW: 2.2,
        barTop: 85,          // tính từ đáy
        barBottom: 51,

        // Ngày + thứ
        dateX: 98,
        dateBase1: 75,
        dateBase2: 53,

        // Địa chỉ (tối đa 2 dòng, vị trí dòng cố định)
        addrMinScale: 0.72,  // thu nhỏ tối đa còn 72% cỡ chuẩn
        addrMax: 260,        // bề rộng tối đa của dòng
        addrBase1: 32,
        addrBase2: 18,

        // Logo góc phải dưới
        logoW: 51,
        logoBase: 21,
        sloganW: 50,
        sloganBase: 11
    };

    const WEEKDAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const VN_SAMPLE = 'Hoà Hưng Đường Thứ Tư Tháng Chân thực 0123456789:,.%' +
        'ĂăÂâĐđÊêÔôƠơƯưẠạẢảẤấẦầẨẩẪẫẬậẮắẰằẲẳẴẵẶặẸẹẺẻẼẽẾếỀềỂểỄễỆệỈỉỊịỌọỎỏỐốỒồỔổỖỗỘộỚớỜờỞởỠỡỢợỤụỦủỨứỪừỬửỮữỰựỲỳỴỵỶỷỸỹ';

    /* ---------------------------------------------------------------------
       Tiện ích vẽ chữ
       --------------------------------------------------------------------- */
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const pad2 = n => String(n).padStart(2, '0');

    function formatDate(dt) {
        return {
            time: `${pad2(dt.getHours())}:${pad2(dt.getMinutes())}`,
            date: `${pad2(dt.getDate())} Tháng ${dt.getMonth() + 1}, ${dt.getFullYear()}`,
            weekday: WEEKDAYS[dt.getDay()]
        };
    }

    // Co/giãn cỡ chữ để chữ rộng đúng targetW
    function fitFontSize(c, text, weight, family, targetW, startPx) {
        c.font = `${weight} ${startPx}px ${family}`;
        const w = c.measureText(text).width || 1;
        return startPx * targetW / w;
    }

    function wrapText(c, text, maxW) {
        const words = text.split(/\s+/).filter(Boolean);
        const lines = [];
        let cur = '';
        for (const raw of words) {
            let word = raw;
            // Từ quá dài: cắt theo ký tự
            while (c.measureText(word).width > maxW) {
                let i = word.length;
                while (i > 1 && c.measureText(word.slice(0, i)).width > maxW) i--;
                if (cur) { lines.push(cur); cur = ''; }
                lines.push(word.slice(0, i));
                word = word.slice(i);
            }
            if (!word) continue;
            const test = cur ? cur + ' ' + word : word;
            if (c.measureText(test).width <= maxW) cur = test;
            else { if (cur) lines.push(cur); cur = word; }
        }
        if (cur) lines.push(cur);
        return lines;
    }

    function ellipsize(c, text, maxW) {
        if (c.measureText(text).width <= maxW) return text;
        let t = text;
        while (t.length > 1 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1);
        return t.trimEnd() + '…';
    }

    // Trả về tối đa 2 dòng; tự thu nhỏ chữ nếu địa chỉ dài, cắt "…" nếu vẫn dài
    function layoutAddress(c, text, s, basePx) {
        const maxW = L.addrMax * s;
        const minPx = basePx * L.addrMinScale;
        for (let px = basePx; px >= minPx; px -= 0.25 * s) {
            c.font = `400 ${px}px ${FONT_TEXT}`;
            const lines = wrapText(c, text, maxW);
            if (lines.length <= 2) return { lines, px };
        }
        c.font = `400 ${minPx}px ${FONT_TEXT}`;
        const lines = wrapText(c, text, maxW);
        const second = ellipsize(c, lines.slice(1).join(' '), maxW);
        return { lines: [lines[0], second], px: minPx };
    }

    /* ---------------------------------------------------------------------
       Vẽ overlay lên canvas có kích thước W x H (nền trong suốt)
       --------------------------------------------------------------------- */
    function drawOverlay(canvas, W, H, data) {
        canvas.width = W;
        canvas.height = H;
        const c = canvas.getContext('2d');
        c.clearRect(0, 0, W, H);

        const s = W / REF_W;
        const y = fromBottom => H - fromBottom * s;

        c.textBaseline = 'alphabetic';
        c.textAlign = 'left';
        c.shadowColor = 'rgba(0,0,0,0.55)';
        c.shadowBlur = 3 * s;
        c.shadowOffsetX = 0;
        c.shadowOffsetY = 1 * s;

        /* --- Giờ: Barlow Condensed 36px theo khung tham chiếu --- */
        // const tf = TIME_FONT;
        // const timeFam = `${tf.css}, "Arial Narrow", sans-serif`;
        // const timePx = TIME_FONT_SIZE * s;
        // c.font = `${tf.weight} ${timePx}px ${timeFam}`;
        // const refW = c.measureText('00:00').width || 1;
        // const hx = clamp((data.timeW * s) / refW, 0.4, 1.6);
        // c.save();
        // c.translate(L.left * s, y(L.timeBase));
        // c.scale(hx, 1);
        // c.fillStyle = COLOR_WHITE;
        // c.fillText(data.time, 0, 0);
        // c.restore();


        /* --- Thanh vàng --- */
        // c.fillStyle = COLOR_YELLOW;
        // c.fillRect((L.barX + data.groupDx) * s, y(L.barTop), L.barW * s, (L.barTop - L.barBottom) * s);

        // /* --- Ngày + thứ (cỡ chữ tự khớp bề rộng mẫu) --- */
        // const datePx = fitFontSize(c, REF_DATE_TEXT, '400', FONT_TEXT, REF_DATE_W * s, 12 * s);
        // c.fillStyle = COLOR_WHITE;
        // c.font = `400 ${datePx}px ${FONT_TEXT}`;
        // c.fillText(data.date, (L.dateX + data.groupDx) * s, y(L.dateBase1));
        // c.fillText(data.weekday, (L.dateX + data.groupDx) * s, y(L.dateBase2));
        /* --- Ngày + thứ --- */
        const datePx = fitFontSize(
            c, REF_DATE_TEXT, '400', FONT_TEXT,
            REF_DATE_W * s, 12 * s
        );

        c.font = `400 ${datePx}px ${FONT_TEXT}`;

        const dateMetrics = c.measureText(data.date);
        const weekdayMetrics = c.measureText(data.weekday);

        const dateBaseline = y(L.dateBase1);
        const weekdayBaseline = y(L.dateBase2);

        const top = dateBaseline -
            (dateMetrics.actualBoundingBoxAscent || datePx * 0.8);

        const bottom = weekdayBaseline +
            (weekdayMetrics.actualBoundingBoxDescent || datePx * 0.2);

        const targetHeight = bottom - top;

        /* --- Giờ: tự động vừa đúng chiều cao cụm ngày + thứ --- */
        const tf = TIME_FONT;
        const timeFam = `${tf.css}, "Arial Narrow", sans-serif`;

        c.font = `${tf.weight} 100px ${timeFam}`;

        const metrics = c.measureText(data.time);

        const rawHeight =
            (metrics.actualBoundingBoxAscent || 80) +
            (metrics.actualBoundingBoxDescent || 20);

        const timePx = 100 * targetHeight / rawHeight;

        c.font = `${tf.weight} ${timePx}px ${timeFam}`;

        const timeMetrics = c.measureText(data.time);

        const timeAscent =
            timeMetrics.actualBoundingBoxAscent || timePx * 0.8;

        const timeBaseline = top + timeAscent;

        const refW = c.measureText('00:00').width || 1;
        const hx = clamp((data.timeW * s) / refW, 0.4, 1.6);

        c.save();
        c.translate(L.left * s, timeBaseline);
        c.scale(hx, 1);
        c.fillStyle = COLOR_WHITE;
        c.fillText(data.time, 0, 0);
        c.restore();

        /* --- Thanh vàng: cao bằng cụm giờ --- */
        c.fillStyle = COLOR_YELLOW;
        c.fillRect(
            (L.barX + data.groupDx) * s,
            top,
            L.barW * s,
            targetHeight
        );

        /* --- Vẽ ngày tháng và thứ --- */
        c.fillStyle = COLOR_WHITE;
        c.font = `400 ${datePx}px ${FONT_TEXT}`;

        c.fillText(
            data.date,
            (L.dateX + data.groupDx) * s,
            dateBaseline
        );

        c.fillText(
            data.weekday,
            (L.dateX + data.groupDx) * s,
            weekdayBaseline
        );

        /* --- Địa chỉ --- */
        const addrBasePx = fitFontSize(c, REF_ADDR_TEXT, '400', FONT_TEXT, REF_ADDR_W * s, 12 * s);
        const addr = layoutAddress(c, data.address, s, addrBasePx);
        c.font = `400 ${addr.px}px ${FONT_TEXT}`;
        c.fillStyle = COLOR_WHITE;
        if (addr.lines[0]) c.fillText(addr.lines[0], L.left * s, y(L.addrBase1));
        if (addr.lines[1]) c.fillText(addr.lines[1], L.left * s, y(L.addrBase2));

        /* --- Logo Timemark (góc phải dưới) --- */
        const right = W - L.rightMargin * s;
        const logoPx = fitFontSize(c, 'Timemark', '700', FONT_LOGO, L.logoW * s, 12 * s);
        c.font = `700 ${logoPx}px ${FONT_LOGO}`;
        const wTime = c.measureText('Time').width;
        const wMark = c.measureText('mark').width;
        const x0 = right - (wTime + wMark);
        c.fillStyle = COLOR_YELLOW;
        c.fillText('Time', x0, y(L.logoBase));
        c.fillStyle = COLOR_WHITE;
        c.fillText('mark', x0 + wTime, y(L.logoBase));

        const slPx = fitFontSize(c, '100% Chân thực', '500', FONT_LOGO, L.sloganW * s, 7 * s);
        c.font = `500 ${slPx}px ${FONT_LOGO}`;
        c.fillStyle = 'rgba(255,255,255,0.92)';
        c.textAlign = 'right';
        c.fillText('100% Chân thực', right, y(L.sloganBase));
        c.textAlign = 'left';
    }

    /* =====================================================================
       Giao diện
       ===================================================================== */
    const $ = id => document.getElementById(id);
    const el = {
        file: $('file'), drop: $('drop'), dropText: $('dropText'),
        addr: $('addr'), dt: $('dt'), now: $('now'), timeW: $('timeW'), groupDx: $('groupDx'), timeWVal: $('timeWVal'), groupDxVal: $('groupDxVal'), resetAdj: $('resetAdj'),
        trimStart: $('trimStart'), trimEnd: $('trimEnd'), trimStartVal: $('trimStartVal'), trimEndVal: $('trimEndVal'),
        cropZoom: $('cropZoom'), cropX: $('cropX'), cropY: $('cropY'), cropZoomVal: $('cropZoomVal'), cropXVal: $('cropXVal'), cropYVal: $('cropYVal'), muteOutput: $('muteOutput'),
        stage: $('stage'), vid: $('vid'), cv: $('cv'), empty: $('empty'),
        play: $('play'), seek: $('seek'), tm: $('tm'), mute: $('mute'),
        recBtn: $('recBtn'), prog: $('prog'), progBar: $('progBar'), status: $('status'),
        result: $('result'), outVid: $('outVid'), dl: $('dl'), shareBtn: $('shareBtn'),
        tabs: [...document.querySelectorAll('[data-tab]')], panels: [...document.querySelectorAll('[data-panel]')]
    };

    let file = null;
    let videoUrl = null;
    let resultUrl = null;
    let busy = false;
    let pendingRestore = null;

    // Lưu thiết lập và video trong IndexedDB trên chính thiết bị, không upload.
    const SETTINGS_KEY = 'timemark-studio-settings-v2';
    const DB_NAME = 'timemark-studio-local';
    const DB_STORE = 'assets';

    function openLocalDB() {
        return new Promise((resolve, reject) => {
            if (!('indexedDB' in window)) return reject(new Error('IndexedDB không khả dụng'));
            const request = indexedDB.open(DB_NAME, 1);
            request.onupgradeneeded = () => {
                if (!request.result.objectStoreNames.contains(DB_STORE)) request.result.createObjectStore(DB_STORE);
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error || new Error('Không mở được bộ nhớ cục bộ'));
        });
    }

    async function saveVideoLocally(f) {
        try {
            const db = await openLocalDB();
            await new Promise((resolve, reject) => {
                const tx = db.transaction(DB_STORE, 'readwrite');
                tx.objectStore(DB_STORE).put({ blob: f, name: f.name, type: f.type, lastModified: f.lastModified }, 'lastVideo');
                tx.oncomplete = resolve;
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error || new Error('Không lưu được video'));
            });
            db.close();
            setStatus('Video và thiết lập đã được lưu cục bộ trên thiết bị.');
        } catch (err) {
            console.warn('Không thể lưu video cục bộ:', err);
            setStatus('Video đang dùng được trong phiên này, nhưng trình duyệt không đủ quyền/dung lượng để lưu qua lần tải lại.', true);
        }
    }

    async function restoreVideoLocally() {
        try {
            const db = await openLocalDB();
            const record = await new Promise((resolve, reject) => {
                const tx = db.transaction(DB_STORE, 'readonly');
                const req = tx.objectStore(DB_STORE).get('lastVideo');
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
            db.close();
            if (!record || !record.blob) return;
            const restored = new File([record.blob], record.name || 'video-restored', {
                type: record.type || record.blob.type || 'video/mp4',
                lastModified: record.lastModified || Date.now()
            });
            pendingRestore = loadSettings();
            pickFile(restored, false);
            applySettings(pendingRestore);
            setStatus('Đã khôi phục video và thiết lập đã lưu trên thiết bị.');
        } catch (err) {
            console.warn('Không thể khôi phục video:', err);
            setStatus('Không thể khôi phục video đã lưu. Hãy chọn lại video đầu vào.', true);
        }
    }

    function collectSettings() {
        return {
            address: el.addr.value, datetime: el.dt.value,
            timeW: el.timeW.value, groupDx: el.groupDx.value,
            cropZoom: el.cropZoom.value, cropX: el.cropX.value, cropY: el.cropY.value,
            ratio: document.querySelector('input[name="ratio"]:checked')?.value || '9:16',
            fit: document.querySelector('input[name="fit"]:checked')?.value || 'cover',
            width: document.querySelector('input[name="width"]:checked')?.value || '1080',
            muteOutput: el.muteOutput.checked
        };
    }

    function saveSettings() {
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(collectSettings())); } catch (err) { console.warn('Không lưu được thiết lập:', err); }
    }

    function loadSettings() {
        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'); } catch { return null; }
    }

    function applySettings(data) {
        if (!data) return;
        if (typeof data.address === 'string') el.addr.value = data.address;
        if (data.datetime) el.dt.value = data.datetime;
        for (const [key, control] of Object.entries({ timeW: el.timeW, groupDx: el.groupDx, cropZoom: el.cropZoom, cropX: el.cropX, cropY: el.cropY })) {
            if (data[key] != null) control.value = data[key];
        }
        for (const name of ['ratio', 'fit', 'width']) {
            if (data[name]) {
                const option = document.querySelector(`input[name="${name}"][value="${data[name]}"]`);
                if (option) option.checked = true;
            }
        }
        if (typeof data.muteOutput === 'boolean') el.muteOutput.checked = data.muteOutput;
        clampDateToNow();
        syncCropLabels();
        if (typeof syncAdj === 'function') syncAdj();
        render();
    }

    const radio = name => document.querySelector(`input[name="${name}"]:checked`).value;

    function dims() {
        const ratio = radio('ratio');
        const W = parseInt(radio('width'), 10);
        const H = ratio === '3:4' ? W * 4 / 3 : W * 16 / 9;
        return { ratio, W, H: Math.round(H), fit: radio('fit') };
    }

    function toLocalInputValue(d) {
        return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    }

    function clampDateToNow() {
        const now = new Date();
        const max = toLocalInputValue(now);
        el.dt.max = max;
        if (el.dt.value && el.dt.value > max) el.dt.value = max;
    }

    function syncTrimLabels() {
        el.trimStartVal.textContent = fmtTime(+el.trimStart.value || 0);
        el.trimEndVal.textContent = fmtTime(+el.trimEnd.value || 0);
    }

    function syncCropLabels() {
        el.cropZoomVal.textContent = `${el.cropZoom.value}%`;
        el.cropXVal.textContent = `${el.cropX.value}%`;
        el.cropYVal.textContent = `${el.cropY.value}%`;
        render();
    }

    function currentData() {
        const d = el.dt.value ? new Date(el.dt.value) : new Date();
        const f = formatDate(isNaN(d) ? new Date() : d);
        return { ...f, address: el.addr.value.replace(/\s+/g, ' ').trim(), timeW: +el.timeW.value, groupDx: +el.groupDx.value };
    }

    function render() {
        const { ratio, W, H, fit } = dims();
        el.stage.style.setProperty('--ar', ratio === '3:4' ? '3 / 4' : '9 / 16');
        el.vid.style.objectFit = fit === 'cover' ? 'cover' : 'contain';
        const zoom = (+el.cropZoom.value || 100) / 100;
        const x = +el.cropX.value || 0, y = +el.cropY.value || 0;
        el.vid.style.transform = `translate(${x}%, ${y}%) scale(${zoom})`;
        drawOverlay(el.cv, W, H, currentData());
    }

    async function loadFonts() {
        const jobs = [
            document.fonts.load('600 36px "Barlow Condensed"', '0123456789:'),
            document.fonts.load('400 20px "Roboto Condensed"', VN_SAMPLE),
            document.fonts.load('500 20px Roboto', VN_SAMPLE),
            document.fonts.load('700 20px Roboto', VN_SAMPLE)
        ].map(p => p.catch(() => null));
        await Promise.all(jobs);
        try { await document.fonts.ready; } catch { /* bỏ qua */ }
        render();
    }

    function fmtTime(t) {
        if (!isFinite(t)) t = 0;
        const m = Math.floor(t / 60);
        const s = Math.floor(t % 60);
        return `${m}:${pad2(s)}`;
    }

    function setStatus(text, isErr = false) {
        el.status.textContent = text;
        el.status.classList.toggle('err', isErr);
    }

    function refreshButtons() {
        el.recBtn.disabled = busy || !file;
        if (!busy) el.recBtn.textContent = 'Xuất video trên thiết bị';
    }

    function setBusy(b) {
        busy = b;
        if (b) el.recBtn.textContent = 'Đang xử lý...';
        refreshButtons();
    }

    function showResult(blob, ext) {
        if (resultUrl) URL.revokeObjectURL(resultUrl);
        resultUrl = URL.createObjectURL(blob);
        const name = 'timemark_' + toLocalInputValue(new Date()).replace(/[-:T]/g, '') + '.' + ext;
        el.outVid.src = resultUrl;
        el.dl.href = resultUrl;
        el.dl.download = name;
        el.result.hidden = false;
        el.shareBtn.hidden = false;
        el.result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setStatus('Xuất xong trên thiết bị này. Video chỉ được giữ tạm trong bộ nhớ trình duyệt cho đến khi tải/chia sẻ.');
    }

    /* ---------- Chọn video ---------- */
    function pickFile(f, autoPlay = true) {
        if (!f || !f.type.startsWith('video/')) {
            setStatus('Vui lòng chọn một file video.', true);
            return;
        }
        file = f;
        saveVideoLocally(f);
        if (videoUrl) URL.revokeObjectURL(videoUrl);
        videoUrl = URL.createObjectURL(f);
        el.vid.onloadedmetadata = () => {
            const duration = Number.isFinite(el.vid.duration) ? el.vid.duration : 0;
            el.trimStart.max = String(duration);
            el.trimEnd.max = String(duration);
            el.trimStart.value = '0';
            el.trimEnd.value = String(duration);
            if (pendingRestore && pendingRestore.trimStart != null) {
                el.trimStart.value = String(clamp(+pendingRestore.trimStart || 0, 0, duration));
                el.trimEnd.value = String(clamp(+pendingRestore.trimEnd || duration, 0, duration));
                if (+el.trimEnd.value <= +el.trimStart.value) el.trimEnd.value = String(duration);
                pendingRestore = null;
            }
            syncTrimLabels();
        };
        el.vid.src = videoUrl;
        el.vid.load();
        el.empty.hidden = true;
        el.dropText.textContent = f.name;
        el.drop.classList.add('has');
        // Gợi ý ngày giờ theo thời điểm file được ghi
        if (f.lastModified) el.dt.value = toLocalInputValue(new Date(Math.min(f.lastModified, Date.now())));
        clampDateToNow();
        [el.play, el.seek, el.mute].forEach(x => x.disabled = false);
        refreshButtons();
        setStatus('Kiểm tra xem trước rồi bấm một nút xuất video.');
        el.result.hidden = true;
        render();
        if (autoPlay) el.vid.play().catch(() => { });
        saveSettings();
    }

    el.file.addEventListener('change', () => pickFile(el.file.files[0]));
    ['dragenter', 'dragover'].forEach(ev => el.drop.addEventListener(ev, e => { e.preventDefault(); el.drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => el.drop.addEventListener(ev, e => { e.preventDefault(); el.drop.classList.remove('over'); }));
    el.drop.addEventListener('drop', e => pickFile(e.dataTransfer.files[0]));

    /* ---------- Phát / tua ---------- */
    function togglePlay() {
        if (!file) return;
        if (el.vid.paused) el.vid.play().catch(() => { }); else el.vid.pause();
    }
    el.play.addEventListener('click', togglePlay);
    el.stage.addEventListener('click', togglePlay);
    el.vid.addEventListener('play', () => el.play.textContent = 'Tạm dừng');
    el.vid.addEventListener('pause', () => el.play.textContent = 'Phát');
    el.vid.addEventListener('timeupdate', () => {
        const d = el.vid.duration || 0;
        if (d) el.seek.value = String(Math.round(el.vid.currentTime / d * 1000));
        el.tm.textContent = `${fmtTime(el.vid.currentTime)} / ${fmtTime(d)}`;
    });
    el.seek.addEventListener('input', () => {
        const d = el.vid.duration || 0;
        if (d) el.vid.currentTime = parseInt(el.seek.value, 10) / 1000 * d;
    });
    el.mute.addEventListener('click', () => {
        el.vid.muted = !el.vid.muted;
        el.mute.textContent = el.vid.muted ? 'Bật tiếng' : 'Tắt tiếng';
    });

    /* ---------- Nhập liệu -> vẽ lại ---------- */
    el.addr.addEventListener('input', render);
    el.dt.addEventListener('input', () => { clampDateToNow(); render(); });
    el.now.addEventListener('click', () => { el.dt.value = toLocalInputValue(new Date()); clampDateToNow(); render(); });
    [el.trimStart, el.trimEnd].forEach(input => input.addEventListener('input', () => {
        const duration = el.vid.duration || 0;
        let a = Math.max(0, Math.min(duration, +el.trimStart.value || 0));
        let b = Math.max(0, Math.min(duration, +el.trimEnd.value || duration));
        if (input === el.trimStart && a >= b) a = Math.max(0, b - 0.1);
        if (input === el.trimEnd && b <= a) b = Math.min(duration, a + 0.1);
        el.trimStart.value = String(a);
        el.trimEnd.value = String(b);
        syncTrimLabels();
        if (input === el.trimStart) el.vid.currentTime = a;
    }));
    [el.cropZoom, el.cropX, el.cropY].forEach(input => input.addEventListener('input', syncCropLabels));
    document.querySelectorAll('input[name="ratio"], input[name="fit"], input[name="width"]')
        .forEach(r => r.addEventListener('change', render));
    if (document.fonts && document.fonts.addEventListener) {
        document.fonts.addEventListener('loadingdone', render);
    }

    /* ---------- Xuất video hoàn toàn trên thiết bị ---------- */
    function pickMime() {
        if (!window.MediaRecorder) return '';
        const list = [
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
            'video/mp4;codecs=avc1',
            'video/mp4',
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm'
        ];
        return list.find(t => MediaRecorder.isTypeSupported(t)) || '';
    }

    function drawVideoFrame(ctx, video, W, H, fit) {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, H);
        const vw = video.videoWidth, vh = video.videoHeight;
        if (!vw || !vh) return;
        const base = fit === 'cover' ? Math.max(W / vw, H / vh) : Math.min(W / vw, H / vh);
        const zoom = (+el.cropZoom.value || 100) / 100;
        const dw = vw * base * zoom, dh = vh * base * zoom;
        const dx = (W - dw) / 2 + (+el.cropX.value / 100) * W;
        const dy = (H - dh) / 2 + (+el.cropY.value / 100) * H;
        ctx.drawImage(video, dx, dy, dw, dh);
        ctx.drawImage(el.cv, 0, 0);
    }

    el.recBtn.addEventListener('click', async () => {
        if (!file || busy) return;
        if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
            setStatus('Thiết bị/trình duyệt này chưa hỗ trợ xuất video trực tiếp. Hãy cập nhật Safari hoặc Chrome mới nhất.', true);
            return;
        }

        const mime = pickMime();
        if (!mime) {
            setStatus('Trình duyệt không có định dạng ghi video tương thích. Hãy thử Safari/Chrome bản mới.', true);
            return;
        }

        const startAt = Math.max(0, +el.trimStart.value || 0);
        const endAt = Math.min(el.vid.duration || Infinity, +el.trimEnd.value || el.vid.duration);
        if (!Number.isFinite(endAt) || endAt <= startAt) {
            setStatus('Thời điểm kết thúc phải lớn hơn thời điểm bắt đầu.', true);
            return;
        }

        setBusy(true);
        el.result.hidden = true;
        el.vid.pause();
        render();

        const { W, H, fit } = dims();
        const out = document.createElement('canvas');
        out.width = W;
        out.height = H;
        const ctx = out.getContext('2d', { alpha: false });
        const v = document.createElement('video');
        v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.preload = 'auto';
        v.src = videoUrl;

        let audioContext = null, stream = null, raf = 0, recorder = null;
        el.prog.hidden = false;
        el.prog.classList.remove('busy');
        el.progBar.style.width = '0%';

        try {
            await new Promise((resolve, reject) => {
                v.onloadedmetadata = resolve;
                v.onerror = () => reject(new Error('Không đọc được video này trên thiết bị.'));
            });

            if (startAt > 0) {
                await new Promise((resolve, reject) => {
                    v.onseeked = resolve;
                    v.onerror = () => reject(new Error('Không tua được đến điểm bắt đầu.'));
                    v.currentTime = startAt;
                });
            }

            stream = out.captureStream(30);

            if (!el.muteOutput.checked && v.captureStream) {
                // Trên một số trình duyệt, lấy track âm thanh trực tiếp từ video source.
                try {
                    const sourceStream = v.captureStream();
                    sourceStream.getAudioTracks().forEach(track => stream.addTrack(track));
                } catch { /* thử AudioContext bên dưới */ }
            }

            if (!el.muteOutput.checked && stream.getAudioTracks().length === 0) {
                try {
                    audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    const source = audioContext.createMediaElementSource(v);
                    const destination = audioContext.createMediaStreamDestination();
                    source.connect(destination);
                    destination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
                    await audioContext.resume();
                } catch { /* thiết bị có thể không cho lấy track âm thanh */ }
            }

            recorder = new MediaRecorder(stream, {
                mimeType: mime,
                videoBitsPerSecond: W >= 1080 ? 10000000 : 6000000
            });
            const chunks = [];
            recorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
            const stopped = new Promise(resolve => { recorder.onstop = resolve; });
            let endedResolve;
            const reachedEnd = new Promise(resolve => { endedResolve = resolve; });

            const onTime = () => {
                const progress = Math.max(0, Math.min(100, Math.round((v.currentTime - startAt) / (endAt - startAt) * 100)));
                el.progBar.style.width = progress + '%';
                setStatus(`Đang xử lý trên thiết bị... ${progress}% · Không khóa màn hình hoặc rời ứng dụng.`);
                if (v.currentTime >= endAt || v.ended) {
                    v.pause();
                    endedResolve();
                }
            };
            v.addEventListener('timeupdate', onTime);
            v.addEventListener('ended', endedResolve);

            const drawFrame = () => {
                drawVideoFrame(ctx, v, W, H, fit);
                raf = requestAnimationFrame(drawFrame);
            };

            recorder.start(300);
            await v.play();
            drawFrame();
            await reachedEnd;
            cancelAnimationFrame(raf);
            drawVideoFrame(ctx, v, W, H, fit);
            await new Promise(resolve => setTimeout(resolve, 250));
            recorder.stop();
            await stopped;
            v.removeEventListener('timeupdate', onTime);

            const type = recorder.mimeType || mime;
            const ext = type.includes('mp4') ? 'mp4' : 'webm';
            const blob = new Blob(chunks, { type });
            showResult(blob, ext);
        } catch (e) {
            cancelAnimationFrame(raf);
            if (recorder && recorder.state !== 'inactive') {
                try { recorder.stop(); } catch { }
            }
            setStatus('Xuất video thất bại: ' + (e && e.message ? e.message : e), true);
        } finally {
            if (stream) stream.getTracks().forEach(track => track.stop());
            if (audioContext) { try { await audioContext.close(); } catch { } }
            v.pause();
            v.removeAttribute('src');
            v.load();
            el.prog.hidden = true;
            setBusy(false);
        }
    });

    el.shareBtn.addEventListener('click', async () => {
        if (!resultUrl || !el.outVid.src) return;
        try {
            const response = await fetch(resultUrl);
            const blob = await response.blob();
            const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
            const name = `timemark_${Date.now()}.${ext}`;
            const fileToShare = new File([blob], name, { type: blob.type });
            if (navigator.canShare && navigator.canShare({ files: [fileToShare] })) {
                await navigator.share({ files: [fileToShare], title: 'Timemark video' });
            } else {
                setStatus('Thiết bị chưa hỗ trợ chia sẻ tệp. Hãy bấm Tải video về.');
            }
        } catch (e) {
            if (e.name !== 'AbortError') setStatus('Không thể mở bảng chia sẻ: ' + e.message, true);
        }
    });

    /* ---------- Sidebar ---------- */
    el.tabs.forEach(tab => tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        el.tabs.forEach(t => t.classList.toggle('active', t === tab));
        el.panels.forEach(p => p.hidden = p.dataset.panel !== target);
        const title = document.getElementById('workspaceTitle');
        if (title) title.textContent = target === 'timemark' ? 'Timemark' : 'Chỉnh clip';
        if (target === 'timemark') render();
    }));

    /* ---------- Tự lưu thiết lập khi người dùng chỉnh ---------- */
    [el.addr, el.dt, el.timeW, el.groupDx, el.cropZoom, el.cropX, el.cropY, el.muteOutput,
        ...document.querySelectorAll('input[name="ratio"], input[name="fit"], input[name="width"]')]
        .forEach(control => {
            control.addEventListener('input', saveSettings);
            control.addEventListener('change', saveSettings);
        });

    /* ---------- Khởi tạo ---------- */
    el.dt.value = toLocalInputValue(new Date());
    const savedSettingsAtStart = loadSettings();
    if (savedSettingsAtStart) applySettings(savedSettingsAtStart);
    clampDateToNow();
    syncTrimLabels();
    syncCropLabels();

    const DEFAULT_TIMEW = 64, DEFAULT_GROUPDX = 0;
    function syncAdj() {
        el.timeWVal.textContent = el.timeW.value;
        el.groupDxVal.textContent = el.groupDx.value;
        render();
    }
    el.timeW.addEventListener('input', syncAdj);
    el.groupDx.addEventListener('input', syncAdj);
    el.resetAdj.addEventListener('click', () => {
        el.timeW.value = DEFAULT_TIMEW;
        el.groupDx.value = DEFAULT_GROUPDX;
        syncAdj();
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) clampDateToNow(); });
    refreshButtons();
    render();
    loadFonts();
    restoreVideoLocally();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
        window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
    }
})();
