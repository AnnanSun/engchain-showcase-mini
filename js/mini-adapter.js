/* ============================================================================
   工程链 ENGCHAIN · 微信小程序化适配层
   ----------------------------------------------------------------------------
   职责：把 App 原型页面在 iframe 内"小程序化"，不改动原型源码，全部通过注入实现：
     1. 微信胶囊区（右上角 ··· / ⊙）+ 顶部避让
     2. 微信状态栏（去掉 App 灵动岛风格）
     3. 微信原生 tabBar（通栏贴底 + 图标文字 + 安全区），替换 App 悬浮 Dock
     4. 微信登录授权弹窗（头像昵称 / 手机号）
     5. G 层入口"App 专享"角标 + 点击必弹下载引导
     6. 小程序导航栏（返回箭头 + 居中标题）
     7. 分享/支付语义适配
   由 preview.html 在 iframe load 后注入执行。
   ============================================================================ */
(function () {
  'use strict';
  if (window.__miniAdapterReady) return;
  window.__miniAdapterReady = true;

  /* 项目根绝对路径（由注入脚本自身 src 推算），用于跨子目录的绝对跳转 */
  var ROOT = (function () {
    try {
      var s = document.currentScript && document.currentScript.src;
      if (s) return s.replace(/js\/mini-adapter\.js[^/]*$/, '');
    } catch (e) {}
    return '/';
  })();

  var KEY = {
    login: 'mini-login-state',
    theme: 'engchain-theme'
  };

  /* ---------- 注入样式 ---------- */
  var css = document.createElement('style');
  css.id = 'mini-adapter-style';
  css.textContent = [
    /* === 1. 微信胶囊 + 状态栏 === */
    '.mini-capsule{position:fixed;top:calc(env(safe-area-inset-top,0px) + 40px);right:8px;z-index:100000;display:flex;align-items:center;gap:0;height:32px;border-radius:16px;background:rgba(255,255,255,.82);border:.5px solid rgba(0,0,0,.08);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 1px 3px rgba(0,0,0,.06);}',
    '.mini-capsule .mc-item{width:38px;height:32px;display:flex;align-items:center;justify-content:center;position:relative;}',
    '.mini-capsule .mc-item:first-child::after{content:"";position:absolute;right:0;top:7px;width:1px;height:18px;background:rgba(0,0,0,.1);}',
    '.mini-capsule .mc-dots{display:flex;gap:3px;}',
    '.mini-capsule .mc-dots i{width:4px;height:4px;border-radius:50%;background:#2A2723;display:block;}',
    '.mini-capsule .mc-ring{width:15px;height:15px;border:2px solid #2A2723;border-radius:50%;position:relative;}',
    '.mini-capsule .mc-ring::after{content:"";position:absolute;inset:3px;background:#2A2723;border-radius:50%;}',
    /* 微信状态栏：时间 + 信号 + 电量（胶囊左侧） */
    '.mini-statusbar{position:fixed;top:calc(env(safe-area-inset-top,0px) + 4px);left:16px;right:16px;z-index:100000;height:32px;display:flex;align-items:center;justify-content:space-between;font-size:14px;font-weight:600;color:#181818;font-family:-apple-system,system-ui,sans-serif;}',
    '.mini-statusbar .ms-right{display:flex;align-items:center;gap:5px;}',
    '.mini-statusbar .ms-signal,.mini-statusbar .ms-wifi,.mini-statusbar .ms-battery{display:flex;align-items:center;}',
    '.mini-statusbar .ms-signal i{width:3px;background:#181818;border-radius:1px;display:block;margin-right:1.5px;}',
    '.mini-statusbar .ms-signal i:nth-child(1){height:5px;}.mini-statusbar .ms-signal i:nth-child(2){height:8px;}.mini-statusbar .ms-signal i:nth-child(3){height:11px;}.mini-statusbar .ms-signal i:nth-child(4){height:14px;}',
    '.mini-statusbar .ms-wifi svg{width:16px;height:16px;fill:#181818;}',
    '.mini-statusbar .ms-battery{width:24px;height:12px;border:1.5px solid #181818;border-radius:3px;position:relative;padding:1.5px;}',
    '.mini-statusbar .ms-battery::after{content:"";position:absolute;right:-3px;top:3px;width:2px;height:5px;background:#181818;border-radius:0 1px 1px 0;}',
    '.mini-statusbar .ms-battery i{display:block;height:100%;background:#181818;border-radius:1px;width:75%;}',
    /* 顶部避让：状态栏一行 + 胶囊/导航栏一行，共 84px */
    '[data-mini] .status-bar{display:none!important;}',
    '[data-mini] .dynamic-island{display:none!important;}',
    '[data-mini] .app-top{padding-top:52px!important;padding-right:118px!important;}',
    '[data-mini] .mini-navbar{top:44px!important;}',

    /* === 2. 微信原生 tabBar（通栏贴底，覆盖 App 悬浮 Dock） === */
    '[data-mini] .app-nav-shell{position:fixed!important;left:0!important;right:0!important;bottom:0!important;width:100%!important;margin:0!important;padding:0!important;height:calc(50px + env(safe-area-inset-bottom,34px))!important;background:#fff!important;border-radius:0!important;border-top:.5px solid rgba(0,0,0,.08)!important;box-shadow:none!important;z-index:99990!important;display:block!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;}',
    '[data-mini] .app-nav-shell .ai-orb-entry{display:none!important;}',
    '[data-mini] .app-tabbar{display:flex!important;position:absolute!important;left:0!important;right:0!important;bottom:0!important;width:100%!important;height:50px!important;border-radius:0!important;background:transparent!important;padding:0!important;margin:0!important;flex:none!important;box-shadow:none!important;transform:none!important;}',
    '[data-mini] .app-tabbar::before,[data-mini] .app-tabbar::after{display:none!important;}',
    '[data-mini] .app-tab{flex:1!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;height:50px!important;padding:4px 0 2px!important;border-radius:0!important;background:transparent!important;color:#7A7A7A!important;transition:none!important;}',
    '[data-mini] .app-tab svg{width:24px!important;height:24px!important;stroke:#7A7A7A!important;transform:none!important;}',
    '[data-mini] .app-tab .tab-label{font-size:10px!important;line-height:1!important;color:#7A7A7A!important;font-weight:400!important;}',
    '[data-mini] .app-tab.active{color:#B08A3C!important;}',
    '[data-mini] .app-tab.active svg{stroke:#B08A3C!important;}',
    '[data-mini] .app-tab.active .tab-label{color:#B08A3C!important;font-weight:500!important;}',
    '[data-mini] .app-tab .badge{position:absolute;top:2px;right:calc(50% - 22px);background:#FA5151!important;color:#fff!important;font-size:9px!important;min-width:15px!important;height:15px!important;line-height:15px!important;border-radius:8px!important;padding:0 4px!important;}',
    '[data-mini] .phone{padding-bottom:0!important;}',
    '[data-mini] .scroll{padding-bottom:calc(50px + env(safe-area-inset-bottom,34px))!important;}',
    '[data-mini] .fixed-cta,[data-mini] .detail-actionbar{bottom:calc(58px + env(safe-area-inset-bottom,34px))!important;}',

    /* === 3. G 层入口角标 === */
    '.mini-g-tag{position:absolute;top:2px;right:2px;z-index:50;font-size:8px;line-height:1;padding:2px 4px;border-radius:6px;background:#FA5151;color:#fff;font-weight:600;white-space:nowrap;box-shadow:0 1px 3px rgba(250,81,81,.3);pointer-events:none;}',
    '[data-mini] .kk-item,[data-mini] .home-channel,[data-mini] .link-card{position:relative;}',
    '[data-mini] .kk-item{overflow:visible!important;}',

    /* === 4. 微信登录授权弹窗 === */
    '.wx-mask{position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;}',
    '.wx-auth{width:100%;background:#fff;border-radius:14px 14px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom,34px));animation:wx-up .25s cubic-bezier(.2,.9,.3,1);}',
    '@keyframes wx-up{from{transform:translateY(100%);}to{transform:translateY(0);}}',
    '.wx-auth-hd{text-align:center;margin-bottom:20px;}',
    '.wx-auth-hd .wx-appico{width:56px;height:56px;border-radius:14px;background:linear-gradient(145deg,#07C160,#06AD56);margin:0 auto 12px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:26px;font-weight:700;}',
    '.wx-auth-hd h4{margin:0 0 6px;font-size:16px;font-weight:600;color:#181818;}',
    '.wx-auth-hd p{margin:0;font-size:12px;color:#888;}',
    '.wx-scope{padding:14px;background:#F7F7F7;border-radius:10px;margin-bottom:18px;}',
    '.wx-scope-t{font-size:13px;font-weight:600;color:#181818;margin-bottom:10px;}',
    '.wx-scope-i{display:flex;align-items:center;gap:10px;font-size:12px;color:#4A4A4A;padding:5px 0;}',
    '.wx-scope-i .ic{width:18px;height:18px;border-radius:50%;background:#07C160;color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;flex:none;}',
    '.wx-btns{display:flex;flex-direction:column;gap:10px;}',
    '.wx-btn{width:100%;height:44px;border-radius:8px;border:0;font-size:15px;font-weight:500;cursor:pointer;}',
    '.wx-btn.primary{background:#07C160;color:#fff;}',
    '.wx-btn.default{background:#F2F2F2;color:#181818;}',
    '.wx-btn.ghost{background:transparent;color:#576B95;}',

    /* === 5. 非首页顶部避让（页面自带 topbar / wb-head，不再额外插导航栏） === */
    /* 状态栏 4~36px + 胶囊行 40~72px → 顶部内容从 44px 起；右上操作区避让胶囊 */
    '[data-mini] body:not([data-tab="home"]) .page-header{padding-top:44px!important;}',
    '[data-mini] body:not([data-tab="home"]) .wb-head{padding-top:44px!important;}',
    '[data-mini] body:not([data-tab="home"]) .topbar{padding-right:77px!important;}',
    '[data-mini] body:not([data-tab="home"]) .ph-top{padding-right:80px!important;}',
    /* 二级页导航条（.navbar，86 个页面）：下移到状态栏下方，右侧避让胶囊 */
    '[data-mini] body:not([data-tab="home"]) .navbar{margin-top:44px!important;padding-right:80px!important;}',

    /* === 6. 通用：隐藏 App 的悬浮玻璃球相关 === */
    '[data-mini] .glass-orb,[data-mini] .orb-guide-tip,[data-mini] .back-to-top{display:none!important;}',

    /* === 7. 首页小程序化改造 === */
    /* 顶部：只留 ENGCHAIN，隐藏登录/定位/搜索（搜索移到下一行） */
    '[data-mini] #home-auth-entry,[data-mini] .app-top .app-location{display:none!important;}',
    /* 搜索栏：独立一行，拉伸，左右边距 16px，完整搜索框边框 */
    '.mini-search-row{padding:18px 16px 12px;margin-top:2px;}',
    '.mini-search-row .brand-search{display:flex!important;width:100%!important;height:38px!important;background:#fff!important;border:1px solid rgba(176,138,60,.22)!important;border-radius:19px!important;padding:0 14px!important;box-shadow:0 1px 3px rgba(120,100,70,.05)!important;}',
    '.mini-search-row .brand-search:focus-visible{border-bottom:1px solid rgba(176,138,60,.22)!important;}',
    '[data-mini] .app-top{justify-content:flex-start!important;padding-bottom:0!important;}',
    /* 金刚区：4 列平均分布 + 展开按钮单独一行 */
    '[data-mini] .home-kk .kk-row.mini-kk-four{grid-template-columns:repeat(4,1fr)!important;}',
    '.mini-kk-more-wrap{display:flex!important;justify-content:center!important;margin-top:2px;}',
    '.mini-kk-more{display:flex;align-items:center;justify-content:center;gap:4px;font-size:11px;color:#8A6A2C;padding:6px 16px;cursor:pointer;}',
    '.mini-kk-more svg{width:12px;height:12px;stroke:#8A6A2C;transition:transform .2s;}',
    '.mini-kk-more.open svg{transform:rotate(180deg);}',
    '[data-mini] .home-kk .kk-item.mini-hidden{display:none!important;}',
    /* 资源/供需 tab：改成微信风格下划线 tab + 位置入口 */
    '[data-mini] .home-tabs .seg{background:transparent!important;padding:0!important;gap:24px!important;border-bottom:1px solid rgba(120,100,70,.1)!important;margin:0 16px 12px!important;}',
    '[data-mini] .home-tabs .seg .seg-item{flex:0 1 auto!important;padding:0 0 10px!important;font-size:14px!important;font-weight:500!important;color:#8A857A!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;position:relative!important;}',
    '[data-mini] .home-tabs .seg .seg-item.active{color:#B08A3C!important;font-weight:600!important;}',
    '[data-mini] .home-tabs .seg .seg-item.active::after{content:"";position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:20px;height:2px;border-radius:2px;background:#B08A3C;}',
    '.mini-loc-tab{margin-left:auto;font-size:12px;color:#8A6A2C;display:flex;align-items:center;gap:3px;}',
    '.mini-loc-tab svg{width:13px;height:13px;stroke:#8A6A2C;}',

    /* === 8. 发现 / 消息 顶栏统一（左品牌 · 中标题 · 右侧操作）===
       胶囊固定为 top:40px / height:32px（占 40~72），中心线 56px。
       这里把两页顶栏行也做成 40~72、高 32px，三者中心线完全重合。
       发现页右侧＝刷新 + 搜索两枚，消息页本来只有搜索一枚，保持原样不加按钮；
       两页的搜索钮都落在同一条右对齐线上（右端 297，胶囊左缘 304）。 */
    '[data-mini] body[data-tab="message"] .page-header,[data-mini] body[data-tab="discover"] .page-header{padding-top:40px!important;}',
    '[data-mini] body[data-tab="message"] .topbar,[data-mini] body[data-tab="discover"] .topbar{position:relative!important;display:flex!important;grid-template-columns:none!important;align-items:center!important;justify-content:space-between!important;height:32px!important;min-height:32px!important;max-height:32px!important;padding:0 77px 0 0!important;margin:0!important;column-gap:0!important;}',
    /* 中标题：相对整屏水平居中 + 行内垂直居中（不受右侧胶囊避让的 padding 影响） */
    '[data-mini] body[data-tab="message"] .topbar .topbar-title,[data-mini] body[data-tab="discover"] .topbar .topbar-title{position:absolute!important;left:50%!important;right:auto!important;top:50%!important;transform:translate(-50%,-50%)!important;margin:0!important;padding:0!important;font-size:17px!important;font-weight:600!important;line-height:1!important;}',
    /* 左侧品牌：两页同字号、同行高 */
    '[data-mini] body[data-tab="message"] .topbar-left,[data-mini] body[data-tab="discover"] .topbar-left{display:flex!important;align-items:center!important;height:32px!important;min-width:0!important;}',
    '[data-mini] body[data-tab="message"] .topbar-left .app-eyebrow,[data-mini] body[data-tab="discover"] .topbar-left .app-eyebrow{font-size:16px!important;line-height:1!important;}',
    /* 右侧操作区：统一 30×30 圆形按钮 + 8px 间距（热区 38px） */
    '[data-mini] body[data-tab="message"] .topbar-right,[data-mini] body[data-tab="discover"] .topbar-right{display:flex!important;align-items:center!important;gap:8px!important;height:32px!important;}',
    '[data-mini] body[data-tab="message"] .topbar-right .icon-btn,[data-mini] body[data-tab="discover"] .topbar-right .tb-ic{position:relative!important;width:30px!important;height:30px!important;min-width:30px!important;flex:none!important;border-radius:50%!important;padding:0!important;margin:0!important;display:flex!important;align-items:center!important;justify-content:center!important;background:rgba(255,255,255,.78)!important;border:1px solid rgba(120,100,70,.14)!important;box-shadow:0 1px 2px rgba(120,100,70,.06)!important;color:#2A2723!important;-webkit-tap-highlight-color:transparent;}',
    '[data-mini] body[data-tab="message"] .topbar-right .icon-btn svg,[data-mini] body[data-tab="discover"] .topbar-right .tb-ic svg{width:16px!important;height:16px!important;stroke-width:1.8!important;}',
    '[data-mini] body[data-tab="message"] .topbar-right .icon-btn::after,[data-mini] body[data-tab="discover"] .topbar-right .tb-ic::after{content:"";position:absolute;inset:-4px;border-radius:50%;}',

    /* === 9. 回到顶部按钮：去掉外圈滚动进度环 ===
       进度环（.bt-ring）的进度弧带 stroke-linecap:round，弧长很短时会在环上
       留一个孤立小圆点（位置左上 10 点方向），在 52px 的玻璃球上非常突兀。
       小程序演示里不需要这层进度语义，整个环隐掉，只留箭头。 */
    '[data-mini] .engchain-backtop .bt-ring{display:none!important;}',
    /* === 9.5 我的 页：整张用户信息卡下移，让开胶囊 ===
       胶囊底边 72px；原先 .wb-head 从 44px 起，56px 头像与两枚 32px 功能按钮正好压在胶囊下面。 */
    '[data-mini] body[data-tab="me"] .wb-head{padding-top:80px!important;}',
    /* 功能按钮与其它 tab 页图标按钮同规格（30×30 圆形 / 16px 描边图标） */
    '[data-mini] body[data-tab="me"] .wb-settings{width:30px!important;height:30px!important;}',
    '[data-mini] body[data-tab="me"] .wb-settings svg{width:16px!important;height:16px!important;stroke-width:1.8!important;}'
  ].join('\n');
  document.head.appendChild(css);

  /* 标记文档已进入小程序模式 */
  document.documentElement.setAttribute('data-mini', '');
  /* 同步 body 的 data-tab 到 <html>：导航栏显示/顶部隐藏的选择器要求 [data-mini][data-tab] 在同一元素上 */
  var __tab = document.body && document.body.getAttribute('data-tab');
  if (__tab) document.documentElement.setAttribute('data-tab', __tab);

  /* ---------- 1. 注入胶囊 + 微信状态栏 ---------- */
  function injectCapsule() {
    // 微信状态栏
    if (!document.querySelector('.mini-statusbar')) {
      var now = new Date();
      var hh = String(now.getHours()).padStart(2, '0');
      var mm = String(now.getMinutes()).padStart(2, '0');
      var sb = document.createElement('div');
      sb.className = 'mini-statusbar';
      sb.innerHTML =
        '<span class="ms-time">' + hh + ':' + mm + '</span>' +
        '<span class="ms-right">' +
          '<span class="ms-signal"><i></i><i></i><i></i><i></i></span>' +
          '<span class="ms-wifi"><svg viewBox="0 0 24 24"><path d="M12 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0-6.5a6 6 0 0 1 4.2 1.7l1.4-1.4A8 8 0 0 0 12 10a8 8 0 0 0-5.6 2.3l1.4 1.4A6 6 0 0 1 12 12Zm0-5a11 11 0 0 1 7.8 3.2l1.4-1.4A13 13 0 0 0 12 5a13 13 0 0 0-9.2 3.8l1.4 1.4A11 11 0 0 1 12 7Z"/></svg></span>' +
          '<span class="ms-battery"><i></i></span>' +
        '</span>';
      document.body.appendChild(sb);
    }
    // 微信胶囊
    if (document.querySelector('.mini-capsule')) return;
    var cap = document.createElement('div');
    cap.className = 'mini-capsule';
    cap.innerHTML =
      '<div class="mc-item" id="mc-more"><span class="mc-dots"><i></i><i></i><i></i></span></div>' +
      '<div class="mc-item" id="mc-close"><span class="mc-ring"></span></div>';
    document.body.appendChild(cap);
    document.getElementById('mc-more').addEventListener('click', function () {
      window.miniAdapter && window.miniAdapter.showMore();
    });
    document.getElementById('mc-close').addEventListener('click', function () {
      window.miniAdapter && window.miniAdapter.exitMiniProgram();
    });
  }

  /* ---------- 2. 注入导航栏 ---------- */
  function injectNavbar() {
    if (document.querySelector('.mini-navbar')) return;
    var nav = document.createElement('div');
    nav.className = 'mini-navbar';
    var title = document.title.replace(/ · 工程链.*$/, '').replace(/ · 小程序.*$/, '') || '工程链';
    nav.innerHTML =
      '<div class="mn-back" id="mn-back"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg></div>' +
      '<span class="mn-title">' + title + '</span>';
    var phone = document.querySelector('.phone');
    if (phone) phone.insertBefore(nav, phone.firstChild);
    document.getElementById('mn-back').addEventListener('click', function () {
      if (window.history.length > 1) window.history.back();
      else location.href = ROOT + 'home.html';
    });
  }

  /* ---------- 3. G 层路径判断 ---------- */
  var G_PREFIXES = [
    'pages/province-agent/', 'pages/distribution/', 'pages/wallet/recharge',
    'pages/wallet/withdraw', 'pages/wallet/bank-cards', 'pages/wallet/invoice',
    'pages/wallet/corp-transfer', 'pages/wallet/payment-method', 'pages/wallet/membership',
    'pages/wallet/index', 'pages/agency/', 'pages/vendor/', 'pages/circles/',
    'pages/demand-pool/', 'pages/platform/', 'pages/profile/delegates',
    'pages/profile/delegate-', 'pages/profile/my-jobs', 'pages/profile/org-members',
    'pages/profile/auth-partner'
  ];
  function isG(url) {
    if (!url) return false;
    var p = String(url).split('?')[0].split('#')[0];
    for (var i = 0; i < G_PREFIXES.length; i++) {
      if (p.indexOf(G_PREFIXES[i]) >= 0) return true;
    }
    return false;
  }

  /* ---------- 4. 引导下载浮层（iframe 内） ---------- */
  function showDownloadSheet() {
    if (document.querySelector('.dl-root')) return;
    var root = document.createElement('div');
    root.className = 'dl-root';
    root.style.cssText = 'position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;';
    root.innerHTML =
      '<div class="dl-sheet" style="width:100%;background:#fff;border-radius:14px 14px 0 0;padding:8px 20px calc(22px + env(safe-area-inset-bottom,34px));animation:wx-up .25s cubic-bezier(.2,.9,.3,1);position:relative;">' +
        '<div style="width:38px;height:4px;border-radius:4px;background:#DDD;margin:4px auto 18px;"></div>' +
        '<button class="dl-x" style="position:absolute;top:16px;right:18px;width:26px;height:26px;border:0;border-radius:50%;background:#F2F2F2;color:#888;font-size:16px;cursor:pointer;">×</button>' +
        '<div style="text-align:center;margin-bottom:16px;">' +
          '<div style="width:56px;height:56px;border-radius:14px;background:linear-gradient(145deg,#B08A3C,#8A6A2C);margin:0 auto 10px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;font-weight:700;">工</div>' +
          '<h4 style="margin:0 0 6px;font-size:17px;font-weight:600;color:#181818;">下载 App，解锁完整功能</h4>' +
          '<span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(176,138,60,.12);border:1px solid rgba(176,138,60,.25);color:#8A6A2C;font-size:12px;font-weight:600;">下载即送 98 积分 · 可解锁一条供需详情</span>' +
        '</div>' +
        '<div style="margin:14px 0 18px;">' +
          '<div style="display:flex;align-items:center;gap:9px;padding:6px 0;font-size:12px;color:#4A4A4A;"><span style="width:16px;height:16px;border-radius:50%;background:#07C160;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;flex:none;">✓</span>详细类信息发布与管理</div>' +
          '<div style="display:flex;align-items:center;gap:9px;padding:6px 0;font-size:12px;color:#4A4A4A;"><span style="width:16px;height:16px;border-radius:50%;background:#07C160;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;flex:none;">✓</span>资金账户、提现与发票</div>' +
          '<div style="display:flex;align-items:center;gap:9px;padding:6px 0;font-size:12px;color:#4A4A4A;"><span style="width:16px;height:16px;border-radius:50%;background:#07C160;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;flex:none;">✓</span>分销返佣与省代工作台</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:9px;">' +
          '<button class="dl-primary" style="width:100%;height:44px;border:0;border-radius:8px;background:#B08A3C;color:#fff;font-size:15px;font-weight:600;cursor:pointer;">立即下载 · 领 98 积分</button>' +
          '<button class="dl-open" style="width:100%;height:44px;border:1px solid #DDD;border-radius:8px;background:#fff;color:#4A4A4A;font-size:14px;cursor:pointer;">已安装，打开 App</button>' +
        '</div>' +
        '<div style="text-align:center;font-size:10px;color:#999;margin-top:12px;">演示版本 · 下载行为为模拟展示</div>' +
      '</div>';
    document.body.appendChild(root);
    var sheet = root.querySelector('.dl-sheet');
    function close() { if (root.parentNode) root.parentNode.removeChild(root); }
    root.querySelector('.dl-x').addEventListener('click', close);
    root.addEventListener('click', function (e) { if (e.target === root) close(); });
    root.querySelector('.dl-primary').addEventListener('click', function () {
      sheet.innerHTML = '<div style="text-align:center;padding:40px 0;"><div class="dl-spin" style="width:28px;height:28px;border:3px solid #F0E5CC;border-top-color:#B08A3C;border-radius:50%;margin:0 auto 14px;animation:spin .8s linear infinite;"></div><p style="font-size:13px;color:#888;">正在准备下载…</p></div>';
      setTimeout(close, 1500);
    });
    root.querySelector('.dl-open').addEventListener('click', function () {
      sheet.innerHTML = '<div style="text-align:center;padding:36px 8px 8px;"><h4 style="margin:0 0 8px;font-size:15px;">未检测到 App</h4><p style="font-size:12px;color:#999;line-height:1.6;margin-bottom:16px;">当前设备未安装工程链 App，是否前往下载？</p><button class="dl-go" style="width:100%;height:44px;border:0;border-radius:8px;background:#B08A3C;color:#fff;font-size:15px;cursor:pointer;">前往下载 · 领 98 积分</button></div>';
      sheet.querySelector('.dl-go').addEventListener('click', function () {
        sheet.innerHTML = '<div style="text-align:center;padding:40px 0;"><div class="dl-spin" style="width:28px;height:28px;border:3px solid #F0E5CC;border-top-color:#B08A3C;border-radius:50%;margin:0 auto 14px;animation:spin .8s linear infinite;"></div><p style="font-size:13px;color:#888;">正在准备下载…</p></div>';
        setTimeout(close, 1500);
      });
    });
  }
  var spinCss = document.createElement('style');
  spinCss.textContent = '@keyframes spin{to{transform:rotate(360deg);}}';
  document.head.appendChild(spinCss);

  /* ---------- 5. 微信登录授权弹窗 ---------- */
  function showWxAuth(mode) {
    if (document.querySelector('.wx-mask')) return;
    var mask = document.createElement('div');
    mask.className = 'wx-mask';
    var isPhone = mode === 'phone';
    mask.innerHTML =
      '<div class="wx-auth">' +
        '<div class="wx-auth-hd">' +
          '<div class="wx-appico">工</div>' +
          '<h4>工程链申请' + (isPhone ? '获取你的手机号' : '获取你的头像昵称') + '</h4>' +
          '<p>用于' + (isPhone ? '账号登录与安全验证' : '完善你的个人资料') + '</p>' +
        '</div>' +
        '<div class="wx-scope">' +
          '<div class="wx-scope-t">申请获取以下权限</div>' +
          '<div class="wx-scope-i"><span class="ic">✓</span>' + (isPhone ? '获得你的手机号码' : '获得你的公开信息（昵称、头像等）') + '</div>' +
        '</div>' +
        '<div class="wx-btns">' +
          '<button class="wx-btn primary" id="wx-allow">允许</button>' +
          '<button class="wx-btn default" id="wx-deny">拒绝</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(mask);
    mask.querySelector('#wx-allow').addEventListener('click', function () {
      var state = {
        logged: true,
        mode: isPhone ? 'phone' : 'profile',
        nickName: isPhone ? '微信用户' : '工程链用户',
        avatar: '',
        phone: isPhone ? '138****0000' : '',
        ts: Date.now()
      };
      try { localStorage.setItem(KEY.login, JSON.stringify(state)); } catch (e) {}
      if (mask.parentNode) mask.parentNode.removeChild(mask);
      if (window.UI && UI.toast) UI.toast('授权成功', 'ok');
      // 刷新"我的"页显示
      if (typeof window.refreshMiniMe === 'function') window.refreshMiniMe();
    });
    mask.querySelector('#wx-deny').addEventListener('click', function () {
      if (mask.parentNode) mask.parentNode.removeChild(mask);
    });
    mask.addEventListener('click', function (e) { if (e.target === mask) mask.parentNode.removeChild(mask); });
  }

  /* ---------- 6. 拦截登录入口 ---------- */
  function patchLogin() {
    // 首页游客登录胶囊
    var entry = document.getElementById('home-auth-entry');
    if (entry && !entry.__miniPatched) {
      entry.__miniPatched = true;
      entry.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        showWxAuth('profile');
      }, true);
      // 视觉改成微信绿色登录按钮
      var b = entry.querySelector('a,button,div');
      if (b) {
        b.style.cssText += ';background:#07C160!important;color:#fff!important;border-radius:18px!important;';
        b.textContent = '微信登录';
      }
    }
    // 登录页：拦截表单提交，改弹授权
    if (location.pathname.indexOf('pages/auth/login.html') >= 0) {
      var form = document.querySelector('.auth-card') || document.querySelector('.phone');
      if (form && !form.__miniPatched) {
        form.__miniPatched = true;
        form.addEventListener('click', function (e) {
          var t = e.target;
          if (t.tagName === 'BUTTON' && /登录|注册/.test(t.textContent)) {
            e.preventDefault(); e.stopPropagation();
            showWxAuth('profile');
          }
        }, true);
      }
    }
  }

  /* ---------- 7. 拦截 G 层跳转（a 点击 + location.href） ---------- */
  function patchGLinks() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a) {
        var href = a.getAttribute('href') || '';
        if (/^https?:|^tel:|^javascript:|^#/.test(href)) return;
        if (isG(href)) { e.preventDefault(); e.stopPropagation(); showDownloadSheet(); return; }
      }
      // 无 href 但 data-action / onclick 触发的 G 层入口（通过文案/类名判断）
      var el = e.target.closest && e.target.closest('[data-action],[data-dev],button');
      if (el && !a) {
        var label = (el.textContent || '').trim();
        var gWords = ['圈子', '需求池', '委托', '客服', 'AI标书'];
        for (var i = 0; i < gWords.length; i++) {
          if (label.indexOf(gWords[i]) >= 0) { e.preventDefault(); e.stopPropagation(); showDownloadSheet(); return; }
        }
      }
    }, true);

    // 劫持 location.assign / location.replace（覆盖 JS 跳转，避免直接改 href 造成递归）
    try {
      var origAssign = window.location.assign.bind(window.location);
      var origReplace = window.location.replace.bind(window.location);
      window.location.assign = function (v) {
        if (isG(v)) { showDownloadSheet(); return; }
        return origAssign(v);
      };
      window.location.replace = function (v) {
        if (isG(v)) { showDownloadSheet(); return; }
        return origReplace(v);
      };
    } catch (e) {
      // 覆盖失败时靠点击拦截已覆盖大部分场景
    }
  }

  /* ---------- 8. G 层入口加角标 ---------- */
  function tagGEntries() {
    var items = document.querySelectorAll('.kk-item, .home-channel');
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      if (el.querySelector('.mini-g-tag')) continue;
      var label = (el.textContent || '').trim();
      var href = el.getAttribute('href') || '';
      var gWords = ['圈子', '需求池', '委托服务', '企业服务'];
      var isGEntry = isG(href) || gWords.some(function (w) { return label.indexOf(w) >= 0; });
      if (isGEntry) {
        var tag = document.createElement('span');
        tag.className = 'mini-g-tag';
        tag.textContent = 'App';
        el.appendChild(tag);
      }
    }
  }

  /* ---------- 9. 首页小程序化改造 ---------- */
  function patchHome() {
    if (location.pathname.indexOf('home.html') < 0) return;
    if (document.documentElement.__miniHomePatched) return; // 已改造

    var appTop = document.querySelector('.app-top');

    // (1) 去掉登录入口（"未登录"胶囊）
    var entry = document.getElementById('home-auth-entry');
    if (entry) entry.style.display = 'none';

    // (2) 顶部只留 ENGCHAIN，右侧是胶囊（fixed），中间不放搜索栏
    //     搜索栏移到下一行独立显示
    if (appTop) {
      var search = appTop.querySelector('.brand-search');
      if (search && !document.querySelector('.mini-search-row')) {
        // 新建独立搜索行，插到 app-top 之后
        var searchRow = document.createElement('div');
        searchRow.className = 'mini-search-row';
        appTop.parentNode.insertBefore(searchRow, appTop.nextSibling);
        // 直接移动原元素（不克隆）：保留 id="brand-search"，
        // ECSearchState.bindTrigger('#brand-search') 绑定的点击监听跟着元素一起搬，点击可正常打开搜索态
        searchRow.appendChild(search);
        search.style.display = '';
      }
    }

    // (3) 删除"成都 · 点击切换城市"那行（如之前版本遗留）
    var oldLocRow = document.querySelector('.mini-loc-row');
    if (oldLocRow) oldLocRow.parentNode.removeChild(oldLocRow);

    // (4) 金刚区：只显示前 4 个，平均分布（改成 4 列 grid）
    var kk = document.querySelector('.home-kk');
    if (kk) {
      var rows = kk.querySelectorAll('.kk-row');
      var allItems = [];
      rows.forEach(function (r) { allItems = allItems.concat(Array.prototype.slice.call(r.querySelectorAll('.kk-item'))); });
      // 第一行设为 4 列平均分布
      if (rows[0]) rows[0].classList.add('mini-kk-four');
      // 隐藏第 5 个之后（含展开按钮本身除外的所有）
      for (var i = 4; i < allItems.length; i++) {
        if (!allItems[i].classList.contains('mini-kk-more')) allItems[i].classList.add('mini-hidden');
      }
      // 添加展开按钮，单独一行
      var moreWrap = document.createElement('div');
      moreWrap.className = 'kk-row mini-kk-more-wrap';
      var more = document.createElement('button');
      more.className = 'kk-item mini-kk-more';
      more.type = 'button';
      more.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg><span>展开全部</span>';
      moreWrap.appendChild(more);
      kk.appendChild(moreWrap);
      more.addEventListener('click', function () {
        var isOpen = more.classList.toggle('open');
        for (var j = 4; j < allItems.length; j++) allItems[j].classList.toggle('mini-hidden', !isOpen);
        more.querySelector('span').textContent = isOpen ? '收起' : '展开全部';
      });
    }

    // (5) 资源/供需 tab 右侧"成都"入口：点击弹切换城市弹窗
    var seg = document.querySelector('.home-tabs .seg');
    if (seg && !document.querySelector('.mini-loc-tab')) {
      var locTab = document.createElement('div');
      locTab.className = 'mini-loc-tab';
      locTab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-5.2-7-11a7 7 0 1 1 14 0c0 5.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>成都';
      locTab.addEventListener('click', function (e) {
        e.stopPropagation();
        // 调用 App 原型自带的城市选择 Bottom Sheet（当前定位+搜索+热门+省份A-Z）
        var city = (locTab.textContent || '成都').trim();
        if (window.UI && UI.cityPicker) {
          UI.cityPicker({
            current: city,
            onSelect: function (c) {
              var name = c.replace(/市$/, '');
              locTab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-5.2-7-11a7 7 0 1 1 14 0c0 5.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>' + name;
              try { localStorage.setItem('engchain-city', name); } catch (err) {}
              if (UI.toast) UI.toast('已切换至 ' + name, 'ok');
            }
          });
        }
      });
      seg.appendChild(locTab);
    }

    document.documentElement.__miniHomePatched = true;
  }

  /* ---------- 10. 分享语义适配 ---------- */
  function patchShare() {
    var els = document.querySelectorAll('[data-action="share"], .share-btn, [onclick*="share"]');
    for (var i = 0; i < els.length; i++) {
      els[i].setAttribute('title', '点击右上角 ··· 转发给好友');
    }
  }

  /* ---------- 对外 API ---------- */
  window.miniAdapter = {
    showWxAuth: showWxAuth,
    showDownloadSheet: showDownloadSheet,
    showMore: function () {
      // 微信胶囊 ··· 菜单模拟
      var m = document.createElement('div');
      m.style.cssText = 'position:fixed;top:44px;right:8px;z-index:100003;background:#fff;border-radius:10px;box-shadow:0 4px 20px rgba(0,0,0,.15);padding:6px 0;min-width:150px;font-size:13px;';
      m.innerHTML =
        '<div data-a="share" style="padding:10px 16px;cursor:pointer;">转发给好友</div>' +
        '<div data-a="moments" style="padding:10px 16px;cursor:pointer;">分享到朋友圈</div>' +
        '<div data-a="reload" style="padding:10px 16px;cursor:pointer;">重新加载</div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) {
        var a = e.target.getAttribute('data-a');
        if (a === 'reload') location.reload();
        else if (window.UI && UI.toast) UI.toast(a === 'share' ? '请转发给好友' : '请分享到朋友圈', 'ok');
        if (m.parentNode) m.parentNode.removeChild(m);
      });
      setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 4000);
    },
    exitMiniProgram: function () {
      if (window.UI && UI.toast) UI.toast('已退出小程序（演示）', 'ok');
    },
    getLoginState: function () {
      try { return JSON.parse(localStorage.getItem(KEY.login) || 'null'); } catch (e) { return null; }
    }
  };

  /* ---------- 初始化 ---------- */
  function init() {
    injectCapsule();
    patchLogin();
    patchGLinks();
    tagGEntries();
    patchShare();
    patchHome();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  // 延迟再跑，等待 common.js 注入 tabbar / 登录入口 / 金刚区渲染
  setTimeout(function () { init(); }, 600);
  setTimeout(function () { tagGEntries(); patchLogin(); patchHome(); }, 1500);
})();
