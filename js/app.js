/* 핏ON — 앱 로직 (정적 웹앱, localStorage 전용·서버 전송 없음) */
(function () {
  'use strict';

  var D = window.FITON_DATA;
  var LOOKS = D.LOOKS;
  var BODY_TYPES = D.BODY_TYPES;
  var SEASONS = D.SEASONS;
  var SITUATIONS = D.SITUATIONS;
  var STORES = D.SHOP_STORES;
  var BODY_PHOTOS = D.BODY_PHOTOS;
  var BODY_PHOTO_KINDS = D.BODY_PHOTO_KINDS;
  var FACE_ANCHORS = D.FACE_ANCHORS;
  var FACE_W_FACTOR = 1.05;
  var FACE_H_FACTOR = 1.12;

  var K = {
    profile: 'fiton.profile.v1',
    photo: 'fiton.photo.v1',
    faceAdj: 'fiton.faceadj.v1',
    faceOnCoordi: 'fiton.faceon.v1',
    saved: 'fiton.saved.v1',
    fitting: 'fiton.fitting.v1',
    notify: 'fiton.notify.v1'
  };

  var NOTIFY_INTERESTS = ['무료 2장 체험', '유료 크레딧', '헤어 추천', '체형 보정'];

  /* ── 저장소 helpers ── */
  function read(k, fb) {
    try { var v = localStorage.getItem(k); return v === null ? fb : JSON.parse(v); } catch (e) { return fb; }
  }
  function write(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return String(Math.round(Number(n) * 10) / 10); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* ── 기본값 ── */
  function defaultSeason() {
    var m = new Date().getMonth();
    if (m === 11 || m <= 1) return 'winter';
    if (m <= 4) return 'spring';
    if (m <= 7) return 'summer';
    return 'autumn';
  }

  function loadProfile() {
    var p = read(K.profile, {}) || {};
    return {
      gender: p.gender === 'f' ? 'f' : 'm',
      height: isFinite(Number(p.height)) ? clamp(Number(p.height), 120, 220) : 175,
      weight: isFinite(Number(p.weight)) ? clamp(Number(p.weight), 30, 250) : 70
    };
  }

  function loadFaceAdj() {
    var a = read(K.faceAdj, {}) || {};
    return {
      scale: isFinite(Number(a.scale)) ? clamp(Number(a.scale), 60, 170) : 100,
      dx: isFinite(Number(a.dx)) ? clamp(Number(a.dx), -14, 14) : 0,
      dy: isFinite(Number(a.dy)) ? clamp(Number(a.dy), -14, 14) : 0
    };
  }

  var savedRaw = read(K.saved, []);
  var notifyRaw = read(K.notify, null);

  var state = {
    tab: 'body',
    profile: loadProfile(),
    photo: typeof read(K.photo, null) === 'string' ? read(K.photo, null) : null,
    faceAdj: loadFaceAdj(),
    faceOnCoordi: read(K.faceOnCoordi, true) !== false,
    saved: Array.isArray(savedRaw) ? savedRaw.filter(function (id) { return !!lookById(id); }) : [],
    fitting: typeof read(K.fitting, null) === 'string' ? read(K.fitting, null) : null,
    notify: notifyRaw && typeof notifyRaw === 'object' ? notifyRaw : null,
    interests: notifyRaw && Array.isArray(notifyRaw.interests) ? notifyRaw.interests.slice() : [],
    season: defaultSeason(),
    situation: 'all'
  };

  /* ── 조회 helpers ── */
  function lookById(id) {
    for (var i = 0; i < LOOKS.length; i++) if (LOOKS[i].id === id) return LOOKS[i];
    return null;
  }
  function seasonLabel(id) {
    for (var i = 0; i < SEASONS.length; i++) if (SEASONS[i].id === id) return SEASONS[i].label;
    return id;
  }
  function situLabel(look) {
    return look.situations.map(function (id) {
      for (var i = 0; i < SITUATIONS.length; i++) if (SITUATIONS[i].id === id) return SITUATIONS[i].label;
      return id;
    }).join(' · ');
  }
  function genderLabel(g) { return g === 'f' ? '여성' : '남성'; }
  function firstLook(gender, season) {
    var t = currentBodyType().label;
    var list = LOOKS.filter(function (l) { return l.gender === gender && l.season === season; });
    var rec = list.filter(function (l) { return l.bodyTags.indexOf(t) !== -1; });
    return rec[0] || list[0] || LOOKS[0];
  }
  function previewLook() {
    var picked = state.fitting ? lookById(state.fitting) : null;
    if (picked && picked.gender === state.profile.gender) return picked;
    return firstLook(state.profile.gender, state.season);
  }

  /* ── 체형 계산 ── */
  function calcBmi() {
    var h = state.profile.height / 100;
    if (!(h > 0)) return 0;
    return state.profile.weight / (h * h);
  }
  function bodyTypeId(b) {
    if (b < 18.5) return 'slim';
    if (b < 23) return 'standard';
    if (b < 25) return 'athletic';
    return 'volume';
  }
  function currentBodyType() { return BODY_TYPES[bodyTypeId(calcBmi())]; }

  /* ── 체형 실사 사진·얼굴 오버레이 helpers ── */
  function bodyPhotoKind(bmi) {
    var id = bodyTypeId(bmi);
    if (id === 'slim') return 'slim';
    if (id === 'volume') return 'broad';
    return 'standard'; /* 표준·슬림탄탄(근육형)은 표준 프레임 + 약간 듬직한 스케일 */
  }
  function bodyPhotoSrc(gender, kind) {
    var set = BODY_PHOTOS[gender] || BODY_PHOTOS.m;
    return set[kind] || set.standard;
  }
  function bodyKindLabel(kind, bmi) {
    return BODY_PHOTO_KINDS[kind] + (bodyTypeId(bmi) === 'athletic' ? ' · 근육형' : '');
  }
  function faceAnchor(key) {
    var a = FACE_ANCHORS[key];
    return a || { x: 50, y: 16, w: 11, h: 11 };
  }
  /* 키·몸무게에 따른 미세 비율 스케일 — 과하게 찌그러지지 않게 ±2% 안으로만 */
  function bodyRatios() {
    var h = state.profile.height, w = state.profile.weight;
    var stdMid = 20.75 * h * h / 10000;
    var rel = stdMid > 0 ? (w - stdMid) / stdMid : 0;
    var typeId = bodyTypeId(calcBmi());
    var sx = 1 + clamp(rel * 0.045, -0.018, 0.022) + (typeId === 'athletic' ? 0.006 : 0);
    var sy = 1 + clamp((h - 172) / 28 * 0.018, -0.018, 0.018);
    return { sx: Math.round(sx * 1000) / 1000, sy: Math.round(sy * 1000) / 1000 };
  }
  function faceOvalStyle(key) {
    var a = faceAnchor(key), adj = state.faceAdj;
    var w = a.w * FACE_W_FACTOR * adj.scale / 100;
    var h = a.h * FACE_H_FACTOR * adj.scale / 100;
    return 'left:' + (a.x + adj.dx).toFixed(2) + '%;top:' + (a.y + adj.dy).toFixed(2) + '%;width:' + w.toFixed(2) + '%;height:' + h.toFixed(2) + '%';
  }
  function positionFaceOval(el, key) {
    if (!el) return;
    var a = faceAnchor(key), adj = state.faceAdj;
    el.style.left = (a.x + adj.dx).toFixed(2) + '%';
    el.style.top = (a.y + adj.dy).toFixed(2) + '%';
    el.style.width = (a.w * FACE_W_FACTOR * adj.scale / 100).toFixed(2) + '%';
    el.style.height = (a.h * FACE_H_FACTOR * adj.scale / 100).toFixed(2) + '%';
  }
  function faceOvalHtml(key, extraClass, alt) {
    return '<div class="face-oval has-photo ' + extraClass + '" data-face-key="' + esc(key) + '" style="' + faceOvalStyle(key) + '">' +
      '<img src="' + state.photo + '" alt="' + esc(alt || '내 얼굴 사진 미리보기') + '"></div>';
  }
  function refreshFaceOverlays() {
    var els = document.querySelectorAll('.face-oval[data-face-key]');
    for (var i = 0; i < els.length; i++) positionFaceOval(els[i], els[i].getAttribute('data-face-key'));
    updateFaceAdjustReadout();
  }
  function fmtSigned(n) { return (n > 0 ? '+' : '') + fmt(n); }
  function updateFaceAdjustReadout() {
    var so = document.getElementById('faceScaleOut'), dxo = document.getElementById('faceDxOut'), dyo = document.getElementById('faceDyOut');
    if (so) so.textContent = Math.round(state.faceAdj.scale) + '%';
    if (dxo) dxo.textContent = fmtSigned(state.faceAdj.dx);
    if (dyo) dyo.textContent = fmtSigned(state.faceAdj.dy);
  }

  /* ── 토스트 ── */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  /* ── 쇼핑 링크 ── */
  function shopLinksHtml(it) {
    return STORES.map(function (st) {
      return '<a class="shop-link" href="' + st.build(it.kw) + '" target="_blank" rel="noopener noreferrer" data-store="' + st.id +
        '" aria-label="' + esc(it.name + ' ' + st.label + '에서 비슷한 옷 찾기') + '">' + st.label + '</a>';
    }).join('');
  }

  /* ── 체형 탭 ── */
  function viewBody() {
    var p = state.profile;
    var bmi = calcBmi();
    var kind = bodyPhotoKind(bmi);
    var src = bodyPhotoSrc(p.gender, kind);
    var kindLabel = bodyKindLabel(kind, bmi);
    var ratio = bodyRatios();
    var adj = state.faceAdj;

    var overlayHtml;
    if (state.photo) {
      overlayHtml = faceOvalHtml(src, 'face-slot', '내 얼굴 사진 미리보기');
    } else {
      var a = faceAnchor(src);
      overlayHtml = '<div class="face-slot" style="left:' + a.x.toFixed(2) + '%;top:' + a.y.toFixed(2) + '%;width:' + (a.w * FACE_W_FACTOR).toFixed(2) + '%;height:' + (a.h * FACE_H_FACTOR).toFixed(2) + '%">내 사진</div>';
    }

    var adjustHtml = state.photo
      ? '<div class="face-adjust" id="faceAdjust" aria-label="내 얼굴 위치 조정">' +
          '<div class="adj-head"><strong>얼굴 맞추기</strong><button type="button" class="link-btn" data-action="reset-face-adj">초기화</button></div>' +
          '<div class="adj-row">' +
            '<label for="faceScale">크기</label>' +
            '<input id="faceScale" type="range" min="60" max="170" step="1" value="' + Math.round(adj.scale) + '" aria-label="얼굴 크기 조절">' +
            '<output id="faceScaleOut" for="faceScale">' + Math.round(adj.scale) + '%</output>' +
          '</div>' +
          '<div class="adj-row">' +
            '<label for="faceDy">상하</label>' +
            '<input id="faceDy" type="range" min="-14" max="14" step="0.5" value="' + adj.dy + '" aria-label="얼굴 상하 위치 조절">' +
            '<output id="faceDyOut" for="faceDy">' + fmtSigned(adj.dy) + '</output>' +
          '</div>' +
          '<div class="adj-row">' +
            '<label for="faceDx">좌우</label>' +
            '<input id="faceDx" type="range" min="-14" max="14" step="0.5" value="' + adj.dx + '" aria-label="얼굴 좌우 위치 조절">' +
            '<output id="faceDxOut" for="faceDx">' + fmtSigned(adj.dx) + '</output>' +
          '</div>' +
        '</div>'
      : '';

    var photoHtml =
      '<div class="frame-wrap">' +
        '<div class="fit-frame body-frame" id="bodyFrame" data-photo-key="' + esc(src) + '">' +
          '<div class="body-stage" id="bodyStage" style="transform:scale(' + ratio.sx + ',' + ratio.sy + ')">' +
            '<img class="fit-model" id="bodyModel" src="' + src + '" alt="' + genderLabel(p.gender) + ' ' + esc(kindLabel) + ' 체형 실사 모델">' +
            overlayHtml +
          '</div>' +
          '<span class="frame-badge" id="bodyBadge">' + genderLabel(p.gender) + ' · ' + esc(kindLabel) + ' 체형</span>' +
        '</div>' +
        '<p class="frame-cap">' + (state.photo
          ? '실사 모델 체형 사진 위에 내 얼굴 사진을 얹어 본 모습이에요 · 실제 AI 합성 아님 · 서버 전송 없음'
          : '키·몸무게에 맞춰 실사 모델 체형 사진이 바뀌어요. 사진을 올리면 모델 얼굴 위에 내 얼굴을 얹어 미리 볼 수 있어요 · 서버 전송 없음') + '</p>' +
        adjustHtml +
        (state.photo
          ? '<div class="thumb-row">' +
              '<img class="face-thumb" src="' + state.photo + '" alt="내 얼굴 사진">' +
              '<button type="button" class="btn btn-sm btn-ghost" data-action="delete-photo">사진 삭제</button>' +
            '</div>'
          : '') +
      '</div>';

    return '' +
      '<section class="hero">' +
        '<h2>키와 몸무게만 넣으면<br>오늘의 코디와 헤어를 골라드려요</h2>' +
        '<p>내 체형에 어울리는 실루엣, 계절별 실사 모델 코디, 어울리는 헤어와 비슷한 옷 찾기까지 한 번에.</p>' +
      '</section>' +

      '<section class="card" aria-labelledby="bodyTitle">' +
        '<div class="card-head"><h3 id="bodyTitle">내 체형</h3><span class="pill" id="bmiPill"></span></div>' +
        '<div class="seg" role="group" aria-label="성별">' +
          '<button type="button" class="seg-btn' + (p.gender === 'm' ? ' is-active' : '') + '" data-gender="m" aria-pressed="' + (p.gender === 'm') + '">남성</button>' +
          '<button type="button" class="seg-btn' + (p.gender === 'f' ? ' is-active' : '') + '" data-gender="f" aria-pressed="' + (p.gender === 'f') + '">여성</button>' +
        '</div>' +
        '<div class="field">' +
          '<div class="field-top"><label for="heightNum">키</label>' +
            '<div class="num-wrap"><input id="heightNum" type="number" inputmode="decimal" min="120" max="220" step="0.5" value="' + fmt(p.height) + '" aria-label="키 (cm)"><span>cm</span></div>' +
          '</div>' +
          '<input id="heightRange" type="range" min="140" max="200" step="0.5" value="' + clamp(p.height, 140, 200) + '" aria-label="키 슬라이더">' +
        '</div>' +
        '<div class="field">' +
          '<div class="field-top"><label for="weightNum">몸무게</label>' +
            '<div class="num-wrap"><input id="weightNum" type="number" inputmode="decimal" min="30" max="250" step="0.5" value="' + fmt(p.weight) + '" aria-label="몸무게 (kg)"><span>kg</span></div>' +
          '</div>' +
          '<input id="weightRange" type="range" min="35" max="140" step="0.5" value="' + clamp(p.weight, 35, 140) + '" aria-label="몸무게 슬라이더">' +
        '</div>' +
      '</section>' +

      '<section class="card photo-card" aria-labelledby="photoTitle">' +
        '<div class="card-head"><h3 id="photoTitle">내 체형 사진 <span class="opt">얼굴 사진 선택</span></h3></div>' +
        photoHtml +
        '<p class="privacy-note">🔒 사진은 서버로 전송·저장되지 않아요. 이 기기 브라우저 안에서만 미리보기로 쓰이고, 언제든 삭제할 수 있어요.</p>' +
        '<div class="photo-actions">' +
          '<button type="button" class="btn btn-ghost" data-action="pick-camera">📷 사진 찍기</button>' +
          '<button type="button" class="btn btn-ghost" data-action="pick-album">🖼 앨범에서 선택</button>' +
        '</div>' +
      '</section>' +

      '<section class="card analysis" id="bodyAnalysis" aria-live="polite"></section>' +

      '<button type="button" class="cta" data-action="goto-coordi">내 스타일 추천 보기 <span class="arrow">→</span></button>';
  }

  function updateAnalysis() {
    var box = document.getElementById('bodyAnalysis');
    if (!box) return;
    var b = calcBmi();
    var t = currentBodyType();
    var h = state.profile.height;
    var low = 18.5 * h * h / 10000;
    var high = 23 * h * h / 10000;
    var pos = clamp((b - 15) / (35 - 15) * 100, 0, 100);

    box.innerHTML =
      '<div class="bmi-top">' +
        '<div class="bmi-num">' + b.toFixed(1) + '<small>BMI</small></div>' +
        '<div class="bmi-type"><span>체형 분류</span><strong>' + t.label + '</strong></div>' +
      '</div>' +
      '<div class="gauge" role="img" aria-label="BMI 지표 ' + b.toFixed(1) + '">' +
        '<i></i><i></i><i></i><i></i>' +
        '<span class="marker" style="left:' + pos.toFixed(1) + '%"></span>' +
      '</div>' +
      '<div class="gauge-labels" aria-hidden="true"><span>저체중</span><span>정상</span><span>과체중</span><span>비만</span></div>' +
      '<p class="std-weight">' + genderLabel(state.profile.gender) + ' · ' + fmt(h) + 'cm 기준 표준 체중 <b>' + low.toFixed(1) + ' ~ ' + high.toFixed(1) + ' kg</b></p>' +
      '<p class="type-summary">' + t.summary + '</p>' +
      '<ul class="guide-list">' + t.guide.map(function (g) { return '<li>' + g + '</li>'; }).join('') + '</ul>' +
      '<p class="note">BMI는 키와 몸무게로 계산한 참고 지표예요(대한비만학회 정상 범위 18.5~22.9). 근육량은 구분하지 못해 운동을 많이 한다면 실제 체형과 다를 수 있어요.</p>';

    var pill = document.getElementById('bmiPill');
    if (pill) pill.textContent = t.label;
    updateBodyPhoto();
    updateFaceAdjustReadout();
  }

  function updateBodyPhoto() {
    var frame = document.getElementById('bodyFrame');
    if (!frame) return;
    var p = state.profile;
    var bmi = calcBmi();
    var kind = bodyPhotoKind(bmi);
    var src = bodyPhotoSrc(p.gender, kind);
    var kindLabel = bodyKindLabel(kind, bmi);

    var badge = document.getElementById('bodyBadge');
    if (badge) badge.textContent = genderLabel(p.gender) + ' · ' + kindLabel + ' 체형';

    var stage = document.getElementById('bodyStage');
    if (stage) { var r = bodyRatios(); stage.style.transform = 'scale(' + r.sx + ',' + r.sy + ')'; }

    var ph = frame.querySelector('.face-slot:not(.face-oval)');
    if (ph) {
      var a = faceAnchor(src);
      ph.style.left = a.x.toFixed(2) + '%';
      ph.style.top = a.y.toFixed(2) + '%';
      ph.style.width = (a.w * FACE_W_FACTOR).toFixed(2) + '%';
      ph.style.height = (a.h * FACE_H_FACTOR).toFixed(2) + '%';
    }
    var ov = frame.querySelector('.face-oval[data-face-key]');
    if (ov && ov.getAttribute('data-face-key') !== src) {
      ov.setAttribute('data-face-key', src);
      positionFaceOval(ov, src);
    }

    if (frame.getAttribute('data-photo-key') === src) return;
    frame.setAttribute('data-photo-key', src);
    var img = document.getElementById('bodyModel');
    if (!img) return;
    img.alt = genderLabel(p.gender) + ' ' + kindLabel + ' 체형 실사 모델';
    if (img.getAttribute('src') === src) return;

    // 체형 분류가 바뀌면 새 사진을 미리 불러온 뒤 부드럽게 페이드 전환
    var token = (frame._photoToken = (frame._photoToken || 0) + 1);
    img.classList.add('is-switching');
    var pre = new Image();
    var swap = function () {
      if (frame._photoToken !== token) return;
      img.src = src;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { if (frame._photoToken === token) img.classList.remove('is-switching'); });
      });
    };
    pre.onload = swap; pre.onerror = swap;
    pre.src = src;
  }

  function syncRanges() {
    [['heightRange', 'height', 140, 200], ['weightRange', 'weight', 35, 140]].forEach(function (cfg) {
      var r = document.getElementById(cfg[0]);
      if (!r) return;
      r.value = clamp(state.profile[cfg[1]], cfg[2], cfg[3]);
      var pct = (Number(r.value) - Number(r.min)) / (Number(r.max) - Number(r.min)) * 100;
      r.style.setProperty('--fill', pct.toFixed(1) + '%');
    });
    ['faceScale', 'faceDy', 'faceDx'].forEach(function (id) {
      var r = document.getElementById(id);
      if (!r) return;
      var pct = (Number(r.value) - Number(r.min)) / (Number(r.max) - Number(r.min)) * 100;
      r.style.setProperty('--fill', pct.toFixed(1) + '%');
    });
  }
  function syncRangeFill(id) {
    var r = document.getElementById(id);
    if (!r) return;
    var pct = (Number(r.value) - Number(r.min)) / (Number(r.max) - Number(r.min)) * 100;
    r.style.setProperty('--fill', pct.toFixed(1) + '%');
  }

  function applyMeasure(kind, raw, opts) {
    opts = opts || {};
    var v = parseFloat(raw);
    if (!isFinite(v)) return;
    var min = kind === 'height' ? 120 : 30;
    var max = kind === 'height' ? 220 : 250;
    if (opts.clamp) v = clamp(v, min, max);
    if (v < min || v > max) return;
    state.profile[kind] = Math.round(v * 10) / 10;
    write(K.profile, state.profile);

    var rangeId = kind === 'height' ? 'heightRange' : 'weightRange';
    var numId = kind === 'height' ? 'heightNum' : 'weightNum';
    var rmin = kind === 'height' ? 140 : 35, rmax = kind === 'height' ? 200 : 140;
    var r = document.getElementById(rangeId);
    var n = document.getElementById(numId);
    if (r) { r.value = clamp(state.profile[kind], rmin, rmax); syncRangeFill(rangeId); }
    if (n && document.activeElement !== n) n.value = fmt(state.profile[kind]);
    if (n && opts.clamp) n.value = fmt(state.profile[kind]);
    updateAnalysis();
  }

  /* ── 코디 탭 ── */
  function viewCoordi() {
    var season = state.season, sit = state.situation, g = state.profile.gender;
    var seasonBtns = SEASONS.map(function (s) {
      return '<button type="button" class="chip' + (s.id === season ? ' is-active' : '') + '" data-season="' + s.id + '" aria-pressed="' + (s.id === season) + '">' + s.label + '</button>';
    }).join('');
    var sitBtns = SITUATIONS.map(function (s) {
      return '<button type="button" class="chip' + (s.id === sit ? ' is-active' : '') + '" data-situation="' + s.id + '" aria-pressed="' + (s.id === sit) + '">' + s.label + '</button>';
    }).join('');

    return '' +
      '<div class="coordi-head">' +
        '<div>' +
          '<h2>계절 코디 &amp; 헤어</h2>' +
          '<p>실사 모델 화보와 착용 아이템, 어울리는 헤어까지.</p>' +
        '</div>' +
        '<div class="seg seg-sm" role="group" aria-label="성별">' +
          '<button type="button" class="seg-btn' + (g === 'm' ? ' is-active' : '') + '" data-gender="m" aria-pressed="' + (g === 'm') + '">남성</button>' +
          '<button type="button" class="seg-btn' + (g === 'f' ? ' is-active' : '') + '" data-gender="f" aria-pressed="' + (g === 'f') + '">여성</button>' +
        '</div>' +
      '</div>' +
      '<div class="filter-block">' +
        '<div class="filter-row"><span class="filter-label">계절</span><div class="chips" role="group" aria-label="계절">' + seasonBtns + '</div></div>' +
        '<div class="filter-row"><span class="filter-label">상황</span><div class="chips" role="group" aria-label="상황">' + sitBtns + '</div></div>' +
      '</div>' +
      '<div class="face-on-bar" id="faceOnBar">' +
        '<div class="face-on-text">' +
          '<strong>내 얼굴 적용</strong>' +
          '<span>' + (state.photo
            ? (state.faceOnCoordi ? '코디 화보 얼굴 자리에 내 사진을 얹은 미리보기 — 실제 AI 합성 아님' : '꺼짐 — 켜면 코디 화보에 내 얼굴을 얹어 보여드려요')
            : '얼굴 사진을 올리면 코디 화보에도 바로 얹어 볼 수 있어요') + '</span>' +
        '</div>' +
        (state.photo
          ? '<button type="button" class="face-toggle' + (state.faceOnCoordi ? ' is-on' : '') + '" id="coordiFaceToggle" role="switch" aria-checked="' + state.faceOnCoordi + '" aria-label="코디 화보에 내 얼굴 적용" data-action="toggle-face-on"><span class="face-toggle-state">' + (state.faceOnCoordi ? 'ON' : 'OFF') + '</span><i aria-hidden="true"></i></button>'
          : '<button type="button" class="btn btn-ghost btn-sm" data-action="pick-album">사진 올리기</button>') +
      '</div>' +
      '<div class="result-line" id="coordiResult"></div>' +
      '<div id="lookList"></div>';
  }

  function filteredLooks() {
    var g = state.profile.gender, s = state.season, sit = state.situation;
    var list = LOOKS.filter(function (l) {
      return l.gender === g && l.season === s && (sit === 'all' || l.situations.indexOf(sit) !== -1);
    });
    var t = currentBodyType().label;
    var rec = [], rest = [];
    list.forEach(function (l) { (l.bodyTags.indexOf(t) !== -1 ? rec : rest).push(l); });
    return rec.concat(rest);
  }

  function lookCardHtml(look) {
    var t = currentBodyType().label;
    var isRec = look.bodyTags.indexOf(t) !== -1;
    var isSaved = state.saved.indexOf(look.id) !== -1;

    var items = look.items.map(function (it) {
      return '<li class="item">' +
        '<div class="item-top"><span class="part">' + it.part + '</span><span class="item-name">' + esc(it.name) + '</span></div>' +
        '<div class="shop-row"><span class="shop-label">비슷한 옷 찾기</span>' + shopLinksHtml(it) + '</div>' +
      '</li>';
    }).join('');

    var hairs = look.hair.map(function (h) {
      return '<div class="hair-item">' +
        '<div class="hair-top"><strong>' + esc(h.name) + '</strong><span class="hair-meta">추천 얼굴형 ' + esc(h.face) + ' · 난이도 ' + esc(h.level) + '</span></div>' +
        '<p>' + esc(h.desc) + '</p>' +
      '</div>';
    }).join('');

    return '<article class="look-card" data-look-id="' + look.id + '">' +
      '<div class="look-media' + (state.photo && state.faceOnCoordi ? ' has-face' : '') + '">' +
        '<img src="' + look.image + '" alt="' + genderLabel(look.gender) + ' ' + seasonLabel(look.season) + ' ' + situLabel(look) + ' 코디 — ' + esc(look.title) + '" loading="lazy" decoding="async">' +
        (state.photo && state.faceOnCoordi ? faceOvalHtml(look.image, 'look-face', '코디 화보에 얹은 내 얼굴 사진 미리보기') : '') +
        '<span class="look-tags"><span>' + seasonLabel(look.season) + '</span><span>' + situLabel(look) + '</span></span>' +
        '<button type="button" class="heart" data-action="toggle-save" data-id="' + look.id + '" aria-pressed="' + isSaved + '" aria-label="' + esc(look.title) + ' 찜하기">♥</button>' +
      '</div>' +
      '<div class="look-body">' +
        '<div class="look-head">' +
          '<h3>' + esc(look.title) + '</h3>' +
          '<div class="tag-row">' +
            '<span class="body-tag">' + look.bodyTags.join('·') + ' 추천</span>' +
            (isRec ? '<span class="body-tag recommend">내 체형 추천</span>' : '') +
          '</div>' +
        '</div>' +
        '<p class="look-note">' + esc(look.bodyNote) + '</p>' +
        '<ul class="items">' + items + '</ul>' +
        '<p class="shop-disclosure">쿠팡 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>' +
        '<div class="hair-block">' +
          '<h4>💇 어울리는 헤어</h4>' +
          '<div class="hair-list">' + hairs + '</div>' +
        '</div>' +
        '<div class="look-actions">' +
          '<button type="button" class="btn btn-dark" data-action="fit-look" data-id="' + look.id + '">이 코디로 피팅 미리보기</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function updateCoordiList() {
    var listEl = document.getElementById('lookList');
    if (!listEl) return;
    var list = filteredLooks();
    var res = document.getElementById('coordiResult');
    var sitLabel = '전체';
    for (var i = 0; i < SITUATIONS.length; i++) if (SITUATIONS[i].id === state.situation) sitLabel = SITUATIONS[i].label;
    if (res) {
      res.innerHTML = '<span><b>' + genderLabel(state.profile.gender) + ' · ' + seasonLabel(state.season) + '</b> · ' + sitLabel + '</span><span>코디 <b>' + list.length + '</b>개</span>';
    }
    if (!list.length) {
      listEl.innerHTML = '<div class="empty"><strong>이 계절·상황에 맞는 코디가 아직 없어요</strong><p>다른 상황을 골라 보거나 전체 코디를 확인해 보세요.</p><button type="button" class="btn btn-dark btn-sm" data-situation="all">전체 상황 보기</button></div>';
      return;
    }
    listEl.innerHTML = list.map(lookCardHtml).join('');
  }

  /* ── 피팅 탭 ── */
  function fittingLook() {
    var l = state.fitting ? lookById(state.fitting) : null;
    if (l) return l;
    return firstLook(state.profile.gender, state.season);
  }

  function viewFitting() {
    var look = fittingLook();
    var hasPhoto = !!state.photo;

    var faceHtml = hasPhoto
      ? '<div class="compare-frame"><img src="' + state.photo + '" alt="내 얼굴 사진"></div>'
      : '<div class="compare-frame"><div class="compare-placeholder"><span>아직 얼굴 사진이 없어요</span><button type="button" class="btn btn-dark" data-action="pick-album">사진 올리기</button></div></div>';

    var hair = look.hair[0];

    var picker = LOOKS.filter(function (l) { return l.gender === state.profile.gender; }).map(function (l) {
      return '<button type="button" class="pick' + (l.id === look.id ? ' is-active' : '') + '" data-pick-look="' + l.id + '" aria-pressed="' + (l.id === look.id) + '">' +
        '<img src="' + l.image + '" alt="" loading="lazy">' +
        '<span>' + seasonLabel(l.season) + ' · ' + situLabel(l) + '</span>' +
      '</button>';
    }).join('');

    var interestChips = NOTIFY_INTERESTS.map(function (name) {
      var on = state.interests.indexOf(name) !== -1;
      return '<button type="button" class="chip interest-chip' + (on ? ' is-active' : '') + '" data-interest="' + esc(name) + '" aria-pressed="' + on + '">' + esc(name) + '</button>';
    }).join('');

    var savedBox = state.notify
      ? '<div class="notify-saved" id="notifySaved">이 기기에 저장된 신청: <b>' + esc(state.notify.email) + '</b> · 관심 기능: ' + esc((state.notify.interests || []).join(', ') || '없음') + (state.notify.at ? ' · ' + esc(new Date(state.notify.at).toLocaleDateString('ko-KR')) + ' 저장' : '') + '</div>'
      : '<div class="notify-saved" id="notifySaved" hidden></div>';

    return '' +
      '<div class="page-head">' +
        '<h2>AI 실사 피팅</h2>' +
        '<p>내 얼굴 사진과 선택한 코디를 나란히 놓고 비교해 보세요.</p>' +
      '</div>' +

      '<section class="card notice-card">' +
        '<span class="notice-badge">오픈 준비 중</span>' +
        '<h3>정식 AI 실사 얼굴·체형 합성은 오픈 준비 중이에요</h3>' +
        '<p>지금은 브라우저 안에서 내 얼굴과 코디 화보를 나란히 비교하는 <b>미리보기</b>만 동작해요. 실시간 AI 합성 서버(API)는 아직 연결 전이고, 정식 오픈 시 아래 방식으로 제공할 예정이에요.</p>' +
        '<ol class="policy-list">' +
          '<li><b>① 무료 체험 2장</b><span>오픈하면 누구나 무료로 2장 합성해 볼 수 있어요.</span></li>' +
          '<li><b>② 유료 크레딧 · 구독</b><span>무료 2장 이후에는 장당 크레딧으로 이용해요.</span></li>' +
          '<li><b>③ 합성 직후 원본 얼굴 사진 즉시 삭제</b><span>합성이 끝나면 서버에 저장하지 않고 바로 지워요.</span></li>' +
        '</ol>' +
      '</section>' +

      '<section class="card compare-card">' +
        '<div class="card-head"><h3>비교 보기</h3><button type="button" class="link-btn" data-action="goto-coordi">코디 바꾸기</button></div>' +
        '<div class="compare-grid">' +
          '<figure class="compare-col"><figcaption>내 얼굴</figcaption>' + faceHtml + '</figure>' +
          '<figure class="compare-col"><figcaption>선택한 코디</figcaption><div class="compare-frame"><img src="' + look.image + '" alt="' + esc(look.title) + '"></div></figure>' +
        '</div>' +
        '<div class="compare-info">' +
          '<strong>' + esc(look.title) + '</strong>' +
          '<span>' + genderLabel(look.gender) + ' · ' + seasonLabel(look.season) + ' · ' + situLabel(look) + '</span>' +
        '</div>' +
        '<div class="hair-mini">💇 어울리는 헤어 <b>' + esc(hair.name) + '</b> — ' + esc(hair.desc) + '</div>' +
        '<div class="compare-actions">' +
          '<button type="button" class="btn btn-dark" data-action="save-compare">비교 이미지로 저장</button>' +
          '<button type="button" class="btn btn-ghost" data-action="pick-album">얼굴 사진 ' + (hasPhoto ? '바꾸기' : '올리기') + '</button>' +
        '</div>' +
        '<p class="note">비교 이미지는 내 얼굴 사진 + 선택한 코디 화보 + 추천 헤어를 한 장의 PNG 카드로 만들어 이 기기에 저장해요. 실제 합성 사진이 아닌 비교용 카드예요.</p>' +
      '</section>' +

      '<section class="card">' +
        '<div class="card-head"><h3>코디 선택</h3><span class="pill navy">' + genderLabel(state.profile.gender) + '</span></div>' +
        '<div class="picker-strip">' + picker + '</div>' +
      '</section>' +

      '<section class="card">' +
        '<div class="card-head"><h3>오픈 알림 신청</h3></div>' +
        '<p>정식 오픈 때 알려드릴 이메일을 남겨 주세요. 지금은 <b>이 기기에만 저장</b>되고 서버로 전송하지 않아요.</p>' +
        '<label class="field-label" for="notifyEmail">이메일</label>' +
        '<input class="text-input" id="notifyEmail" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" value="' + esc(state.notify ? state.notify.email : '') + '">' +
        '<div class="interest-wrap"><span class="field-label">관심 기능 <span class="opt">여러 개 선택</span></span><div class="chips">' + interestChips + '</div></div>' +
        '<button type="button" class="btn btn-dark btn-block" data-action="save-notify" style="margin-top:14px">알림 신청 저장</button>' +
        '<div class="notify-status" id="notifyStatus" role="status" aria-live="polite"></div>' +
        savedBox +
      '</section>' +

      '<section class="card">' +
        '<div class="card-head"><h3>API 단가 참고</h3><span class="pill navy">참고용</span></div>' +
        '<p>가상피팅(VTO) API는 보통 합성 이미지 1장당 과금이에요. 2026년 12월 공개된 해외 API 요금 목록을 보면 장당 약 <b>$0.02 ~ $0.09</b>(업체·모델마다 다름) 수준이에요.</p>' +
        '<ul class="price-list">' +
          '<li>오픈 시 <b>무료 체험 2장</b> → 이후 <b>장당 크레딧</b> 차감 예정이에요.</li>' +
          '<li>원가(장당 약 $0.02~$0.09)와 운영비를 더해 크레딧 가격을 정하고, 확정되면 앱 안에 공지할게요.</li>' +
          '<li>상업적 이용이 허용된 API만 사용할 예정이에요(연구용·비상업 라이선스 모델 제외).</li>' +
        '</ul>' +
        '<p class="note">실제 요금·단가 및 결제 방식은 정식 오픈 시 확정돼요.</p>' +
      '</section>';
  }

  /* ── 찜 탭 ── */
  function savedCardHtml(look) {
    var items = look.items.map(function (it) {
      return '<li>' +
        '<div class="item-top"><span class="part">' + it.part + '</span><span class="item-name">' + esc(it.name) + '</span></div>' +
        '<div class="shop-row">' + shopLinksHtml(it) + '</div>' +
      '</li>';
    }).join('');
    return '<article class="saved-card" data-look-id="' + look.id + '">' +
      '<div class="saved-top">' +
        '<img src="' + look.image + '" alt="' + esc(look.title) + '" loading="lazy">' +
        '<div class="saved-info">' +
          '<h3>' + esc(look.title) + '</h3>' +
          '<p class="saved-meta">' + genderLabel(look.gender) + ' · ' + seasonLabel(look.season) + ' · ' + situLabel(look) + '</p>' +
          '<div class="tag-row"><span class="body-tag">' + look.bodyTags.join('·') + ' 추천</span></div>' +
        '</div>' +
        '<button type="button" class="icon-x" data-action="toggle-save" data-id="' + look.id + '" aria-label="' + esc(look.title) + ' 찜 삭제" title="찜 삭제">✕</button>' +
      '</div>' +
      '<ul class="saved-items">' + items + '</ul>' +
      '<p class="shop-disclosure">쿠팡 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>' +
      '<div class="saved-actions">' +
        '<button type="button" class="btn btn-dark btn-sm" data-action="fit-look" data-id="' + look.id + '">피팅으로 보기</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="toggle-save" data-id="' + look.id + '">찜 삭제</button>' +
      '</div>' +
    '</article>';
  }

  function viewSaved() {
    var p = state.profile;
    var t = currentBodyType();
    var savedLooks = state.saved.map(lookById).filter(Boolean);
    var listHtml = savedLooks.length
      ? savedLooks.map(savedCardHtml).join('')
      : '<div class="empty"><strong>아직 찜한 코디가 없어요</strong><p>코디 탭에서 마음에 드는 코디의 ♥를 눌러 모아 보세요.</p><button type="button" class="btn btn-dark btn-sm" data-action="goto-coordi">코디 보러 가기</button></div>';

    return '' +
      '<div class="page-head"><h2>찜한 스타일</h2><p>마음에 든 코디를 모아 두었어요.</p></div>' +
      '<section class="card profile-summary">' +
        '<div class="profile-main">' +
          '<span class="avatar-circle">' + (p.gender === 'm' ? 'M' : 'F') + '</span>' +
          '<div><strong>' + genderLabel(p.gender) + ' · ' + fmt(p.height) + 'cm · ' + fmt(p.weight) + 'kg</strong><span>BMI ' + calcBmi().toFixed(1) + ' · ' + t.label + '</span></div>' +
        '</div>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="goto-body">체형 수정</button>' +
      '</section>' +
      '<div id="savedList">' + listHtml + '</div>';
  }

  /* ── 렌더 ── */
  function updateNav() {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === state.tab;
      tabs[i].classList.toggle('is-active', on);
      if (on) tabs[i].setAttribute('aria-current', 'page'); else tabs[i].removeAttribute('aria-current');
    }
    var badge = document.getElementById('savedBadge');
    if (badge) {
      if (state.saved.length > 0) { badge.hidden = false; badge.textContent = String(state.saved.length); }
      else badge.hidden = true;
    }
  }

  function footHtml() {
    return '<footer class="app-foot">' +
      '<p class="disclosure">이 앱의 쿠팡 링크는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>' +
      '<p class="foot-note">핏ON · 체형·사진·찜 기록은 이 기기에만 저장돼요</p>' +
    '</footer>';
  }

  function render() {
    var view = document.getElementById('view');
    if (!view) return;
    var html;
    if (state.tab === 'body') html = viewBody();
    else if (state.tab === 'coordi') html = viewCoordi();
    else if (state.tab === 'fitting') html = viewFitting();
    else html = viewSaved();
    view.innerHTML = html + footHtml();

    if (state.tab === 'body') { updateAnalysis(); syncRanges(); }
    if (state.tab === 'coordi') updateCoordiList();
    updateNav();
  }

  function rerenderKeepScroll() {
    var y = window.scrollY;
    render();
    window.scrollTo(0, y);
  }

  function switchTab(tab) {
    if (['body', 'coordi', 'fitting', 'saved'].indexOf(tab) === -1) return;
    state.tab = tab;
    render();
    window.scrollTo(0, 0);
  }

  /* ── 동작들 ── */
  function setGender(g) {
    if (g !== 'm' && g !== 'f') return;
    if (state.profile.gender === g) return;
    state.profile.gender = g;
    write(K.profile, state.profile);
    var fl = state.fitting ? lookById(state.fitting) : null;
    if (fl && fl.gender !== g) { state.fitting = null; write(K.fitting, null); }
    rerenderKeepScroll();
  }

  function toggleSave(id) {
    var look = lookById(id);
    if (!look) return;
    var i = state.saved.indexOf(id);
    if (i === -1) { state.saved.push(id); toast('찜한 스타일에 담았어요 ♥'); }
    else { state.saved.splice(i, 1); toast('찜에서 뺐어요'); }
    write(K.saved, state.saved);
    rerenderKeepScroll();
  }

  function selectLook(id) {
    if (!lookById(id)) return;
    state.fitting = id;
    write(K.fitting, state.fitting);
  }

  function toggleInterest(name) {
    var i = state.interests.indexOf(name);
    if (i === -1) state.interests.push(name); else state.interests.splice(i, 1);
    var btn = document.querySelector('[data-interest="' + name + '"]');
    if (btn) {
      var on = state.interests.indexOf(name) !== -1;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    }
  }

  function setNotifyStatus(msg, isErr) {
    var el = document.getElementById('notifyStatus');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('err', !!isErr);
  }

  function saveNotify() {
    var input = document.getElementById('notifyEmail');
    var email = (input && input.value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setNotifyStatus('이메일 주소를 정확히 적어 주세요. 예: name@example.com', true);
      return;
    }
    if (!state.interests.length) {
      setNotifyStatus('관심 기능을 하나 이상 골라 주세요.', true);
      return;
    }
    state.notify = { email: email, interests: state.interests.slice(), at: new Date().toISOString() };
    write(K.notify, state.notify);
    setNotifyStatus('이 기기에 알림 신청 내용을 저장했어요. 아직 서버로 보내지 않아요.', false);
    var box = document.getElementById('notifySaved');
    if (box) {
      box.hidden = false;
      box.innerHTML = '이 기기에 저장된 신청: <b>' + esc(state.notify.email) + '</b> · 관심 기능: ' + esc(state.notify.interests.join(', ')) + ' · ' + esc(new Date(state.notify.at).toLocaleDateString('ko-KR')) + ' 저장';
    }
  }

  /* ── 얼굴 사진 (로컬 전용) ── */
  function resetFaceAdj(silent) {
    state.faceAdj = { scale: 100, dx: 0, dy: 0 };
    write(K.faceAdj, state.faceAdj);
    [['faceScale', 100], ['faceDy', 0], ['faceDx', 0]].forEach(function (c) {
      var r = document.getElementById(c[0]);
      if (r) { r.value = c[1]; syncRangeFill(c[0]); }
    });
    refreshFaceOverlays();
    if (!silent) toast('얼굴 크기·위치를 기본값으로 되돌렸어요');
  }

  function toggleFaceOnCoordi() {
    if (!state.photo) { toast('먼저 내 얼굴 사진을 올려주세요'); return; }
    state.faceOnCoordi = !state.faceOnCoordi;
    write(K.faceOnCoordi, state.faceOnCoordi);
    toast(state.faceOnCoordi ? '코디 화보에 내 얼굴을 적용했어요 (로컬 미리보기)' : '코디 화보 얼굴 적용을 껐어요');
    rerenderKeepScroll();
  }

  function deletePhoto() {
    state.photo = null;
    try { localStorage.removeItem(K.photo); } catch (e) {}
    resetFaceAdj(true);
    toast('내 얼굴 사진을 이 기기에서 삭제했어요');
    rerenderKeepScroll();
  }

  function handlePhoto(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('이미지 파일만 올릴 수 있어요'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var max = 900;
          var w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) { toast('사진을 불러오지 못했어요'); return; }
          var sc = Math.min(1, max / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
          var c = document.createElement('canvas');
          c.width = cw; c.height = ch;
          c.getContext('2d').drawImage(img, 0, 0, cw, ch);
          var data = c.toDataURL('image/jpeg', 0.86);
          state.photo = data;
          var ok = write(K.photo, data);
          resetFaceAdj(true);
          toast(ok ? '내 얼굴 사진을 이 기기에서만 불러왔어요 · 아래 슬라이더로 얼굴에 맞춰 보세요' : '사진을 불러왔어요(용량이 커 저장은 되지 않아요)');
          render();
        } catch (err) {
          toast('사진을 불러오지 못했어요');
        }
      };
      img.onerror = function () { toast('사진을 불러오지 못했어요'); };
      img.src = fr.result;
    };
    fr.onerror = function () { toast('사진을 불러오지 못했어요'); };
    fr.readAsDataURL(file);
  }

  /* ── 비교 이미지 저장 (canvas → PNG) ── */
  function loadImg(src) {
    return new Promise(function (resolve, reject) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { reject(new Error('image load failed')); };
      im.src = src;
    });
  }

  function drawCover(ctx, img, x, y, w, h, r) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    var sc = Math.max(w / iw, h / ih);
    var sw = w / sc, sh = h / sc;
    var sx = (iw - sw) / 2, sy = (ih - sh) / 2;
    ctx.save();
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  function wrapLines(ctx, text, maxWidth) {
    var lines = [], line = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      if (ctx.measureText(line + ch).width > maxWidth && line) { lines.push(line); line = ch; }
      else line += ch;
    }
    if (line) lines.push(line);
    return lines;
  }

  function saveCompare() {
    var look = fittingLook();
    if (!state.photo) {
      toast('먼저 내 얼굴 사진을 올려주세요');
      return;
    }
    var W = 1080, H = 1620;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    var FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", "Noto Sans CJK KR", sans-serif';

    Promise.all([loadImg(state.photo), loadImg(look.image)]).then(function (imgs) {
      var faceImg = imgs[0], lookImg = imgs[1];

      // 바탕
      ctx.fillStyle = '#F8F7F4';
      ctx.fillRect(0, 0, W, H);
      // 상단 밴드
      ctx.fillStyle = '#161618';
      ctx.fillRect(0, 0, W, 10);

      // 브랜드
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#161618';
      ctx.font = '800 58px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText('핏ON', 70, 116);
      var bw = ctx.measureText('핏ON').width;
      ctx.fillStyle = '#BC5A31';
      ctx.beginPath(); ctx.arc(70 + bw + 18, 100, 9, 0, Math.PI * 2); ctx.fill();

      // 날짜
      var now = new Date();
      var dateStr = now.getFullYear() + '.' + String(now.getMonth() + 1).padStart(2, '0') + '.' + String(now.getDate()).padStart(2, '0');
      ctx.fillStyle = '#6E6A64';
      ctx.font = '600 28px ' + FONT;
      ctx.textAlign = 'right';
      ctx.fillText(dateStr, W - 70, 110);

      // 제목
      ctx.textAlign = 'left';
      ctx.fillStyle = '#161618';
      ctx.font = '800 46px ' + FONT;
      ctx.fillText(look.title, 70, 204);
      ctx.fillStyle = '#6E6A64';
      ctx.font = '600 27px ' + FONT;
      ctx.fillText(genderLabel(look.gender) + ' · ' + seasonLabel(look.season) + ' · ' + situLabel(look), 70, 250);

      // 비교 패널
      var py = 336, pw = 440, ph = 587;
      ctx.fillStyle = '#6E6A64';
      ctx.font = '700 26px ' + FONT;
      ctx.fillText('내 얼굴', 70, py - 14);
      ctx.fillText('선택한 코디', 570, py - 14);
      drawCover(ctx, faceImg, 70, py, pw, ph, 24);
      drawCover(ctx, lookImg, 570, py, pw, ph, 24);

      // 착용 아이템
      var y = py + ph + 76;
      ctx.fillStyle = '#161618';
      ctx.font = '800 30px ' + FONT;
      ctx.fillText('착용 아이템', 70, y);
      y += 46;
      ctx.font = '600 25px ' + FONT;
      for (var i = 0; i < look.items.length; i++) {
        var it = look.items[i];
        ctx.fillStyle = '#9A958D';
        ctx.fillText(it.part, 70, y);
        ctx.fillStyle = '#2C2B2E';
        ctx.fillText(it.name, 168, y);
        y += 43;
      }

      // 헤어 추천
      y += 18;
      ctx.fillStyle = '#161618';
      ctx.font = '800 30px ' + FONT;
      ctx.fillText('어울리는 헤어', 70, y);
      y += 42;
      for (var j = 0; j < look.hair.length; j++) {
        var h = look.hair[j];
        ctx.fillStyle = '#161618';
        ctx.font = '800 26px ' + FONT;
        ctx.fillText(h.name, 70, y);
        var nw = ctx.measureText(h.name).width;
        ctx.fillStyle = '#6E6A64';
        ctx.font = '600 22px ' + FONT;
        ctx.fillText('추천 얼굴형 ' + h.face + ' · 난이도 ' + h.level, 70 + nw + 16, y);
        y += 36;
        if (j === 0) {
          ctx.fillStyle = '#6E6A64';
          ctx.font = '500 23px ' + FONT;
          var lines = wrapLines(ctx, h.desc, W - 140).slice(0, 2);
          for (var k = 0; k < lines.length; k++) { ctx.fillText(lines[k], 70, y); y += 32; }
        }
        y += 8;
      }

      // 푸터
      ctx.fillStyle = '#9A958D';
      ctx.font = '600 22px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText('핏ON · AI 실사 피팅 오픈 준비 중 · 비교용 미리보기(실제 합성 아님)', W / 2, H - 42);

      c.toBlob(function (blob) {
        if (!blob) { toast('이미지를 저장하지 못했어요'); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'fiton-style-compare-' + look.id + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        toast('비교 이미지를 PNG로 저장했어요');
      }, 'image/png');
    }).catch(function () {
      toast('이미지를 불러오지 못해 저장할 수 없어요');
    });
  }

  /* ── 이벤트 ── */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-tab],[data-gender],[data-season],[data-situation],[data-action],[data-pick-look],[data-interest]') : null;
    if (!t) return;

    if (t.dataset.tab) { switchTab(t.dataset.tab); return; }
    if (t.dataset.gender) { setGender(t.dataset.gender); return; }
    if (t.dataset.season) { state.season = t.dataset.season; rerenderKeepScroll(); return; }
    if (t.dataset.situation) { state.situation = t.dataset.situation; rerenderKeepScroll(); return; }
    if (t.dataset.pickLook) { selectLook(t.dataset.pickLook); rerenderKeepScroll(); return; }
    if (t.dataset.interest) { toggleInterest(t.dataset.interest); return; }

    var a = t.dataset.action;
    if (a === 'goto-coordi') switchTab('coordi');
    else if (a === 'goto-body') switchTab('body');
    else if (a === 'pick-album') { var fa = document.getElementById('faceAlbum'); if (fa) fa.click(); }
    else if (a === 'pick-camera') { var fc = document.getElementById('faceCamera'); if (fc) fc.click(); }
    else if (a === 'delete-photo') deletePhoto();
    else if (a === 'toggle-save') toggleSave(t.dataset.id);
    else if (a === 'fit-look') { selectLook(t.dataset.id); switchTab('fitting'); }
    else if (a === 'save-compare') saveCompare();
    else if (a === 'save-notify') saveNotify();
    else if (a === 'reset-face-adj') resetFaceAdj(false);
    else if (a === 'toggle-face-on') toggleFaceOnCoordi();
  });

  document.addEventListener('input', function (e) {
    var id = e.target && e.target.id;
    if (id === 'heightRange' || id === 'heightNum') {
      applyMeasure('height', e.target.value, { clamp: id === 'heightRange' });
      if (id === 'heightNum') {
        var h = document.getElementById('heightRange');
        if (h) h.value = clamp(state.profile.height, 140, 200);
      }
      if (id === 'heightNum') { /* range value synced after clamp only on change */ }
    } else if (id === 'weightRange' || id === 'weightNum') {
      applyMeasure('weight', e.target.value, { clamp: id === 'weightRange' });
      if (id === 'weightNum') {
        var w = document.getElementById('weightRange');
        if (w) w.value = clamp(state.profile.weight, 35, 140);
      }
    } else if (id === 'faceScale' || id === 'faceDx' || id === 'faceDy') {
      var fv = parseFloat(e.target.value);
      if (!isFinite(fv)) return;
      if (id === 'faceScale') state.faceAdj.scale = clamp(fv, 60, 170);
      else if (id === 'faceDx') state.faceAdj.dx = clamp(fv, -14, 14);
      else state.faceAdj.dy = clamp(fv, -14, 14);
      write(K.faceAdj, state.faceAdj);
      syncRangeFill(id);
      refreshFaceOverlays();
    }
  });

  document.addEventListener('change', function (e) {
    var id = e.target && e.target.id;
    if (id === 'heightNum') applyMeasure('height', e.target.value, { clamp: true });
    else if (id === 'weightNum') applyMeasure('weight', e.target.value, { clamp: true });
    else if (id === 'faceAlbum' || id === 'faceCamera') {
      var inp = e.target;
      var f = inp.files && inp.files[0];
      inp.value = '';
      if (f) handlePhoto(f);
    }
  });

  /* 시작 */
  render();

  /* PWA 서비스 워커 등록 (오프라인 껍데기 캐시) */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('sw.js').catch(function () {}); } catch (e) {}
    });
  }
})();
