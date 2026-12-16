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
    /* 微信 tabBar 中间发布入口：4 个 tab 让出中间一位，中央凸起圆形按钮 */
    '[data-mini] .app-tabbar .app-tab{flex:0 0 20%!important;}',
    '[data-mini] .app-tabbar .app-tab:nth-child(1),[data-mini] .app-tabbar .app-tab:nth-child(2){margin-right:0!important;}',
    '[data-mini] .app-tabbar .app-tab:nth-child(3){margin-left:20%!important;}',
    '[data-mini] .mini-publish-tab{position:absolute!important;left:50%!important;bottom:8px!important;transform:translateX(-50%)!important;width:48px!important;height:48px!important;border-radius:50%!important;background:linear-gradient(145deg,#C9A45C,#B08A3C)!important;border:3px solid #fff!important;box-shadow:0 3px 12px rgba(120,90,40,.28)!important;display:flex!important;align-items:center!important;justify-content:center!important;color:#fff!important;z-index:2!important;text-decoration:none!important;-webkit-tap-highlight-color:transparent;}',
    '[data-mini] .mini-publish-tab svg{width:24px!important;height:24px!important;stroke:#fff!important;stroke-width:2!important;}',
    /* 中间凸起按钮严格对齐 App 那颗纯 + 圆球：不加文字（原来这里挂过「发布」两个字，
       定位点在按钮下方 4px，正好越过视口底边被裁掉，界面上从来就看不见，代码是死的） */
    /* 回到顶部圆钮让开凸起的发布按钮，避免两个圆叠在一起 */
    '[data-mini] .engchain-backtop[style*="bottom"]{bottom:96px!important;}',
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
    '[data-mini] .kk-item,[data-mini] .home-channel,[data-mini] .link-card,[data-mini] .tool-item,[data-mini] .af-item{position:relative;}',
    /* 常用服务的格子比首页金刚区窄，角标要贴到图标右上角外侧，别压住图标本身 */
    '[data-mini] .tool-item .mini-g-tag{top:-6px;right:-3px;}',
    /* 全部功能页（43 项功能矩阵）：角标贴格子右上角，图标区本身已有 ✓/锁徽章，角标不压它 */
    '[data-mini] .af-item .mini-g-tag{top:-4px;right:-3px;}',
    '[data-mini] .kk-item{overflow:visible!important;}',

    /* 首页金刚区：投资融资（与发现页重叠、带金融属性）、联系客服（收敛至我的→设置）
       运行时强隐藏，防止 iframe 缓存旧版 home.html 时这两个入口重新出现 */
    '[data-mini] .kk-item.mini-kk-removed{display:none!important;}',
    '[data-mini] .home-kk .kk-row{grid-template-columns:repeat(4,1fr)!important;}',

    /* === 4. 微信手机号授权弹窗（对齐 getPhoneNumber 系统样式） === */
    '.wx-mask{position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;}',
    '.wx-auth{width:100%;background:#fff;border-radius:14px 14px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom,34px));animation:wx-up .25s cubic-bezier(.2,.9,.3,1);}',
    '@keyframes wx-up{from{transform:translateY(100%);}to{transform:translateY(0);}}',
    '.wx-auth-hd{text-align:left;margin-bottom:18px;}',
    '.wx-auth-hd .wx-appico{width:46px;height:46px;border-radius:11px;background:linear-gradient(145deg,#C9A45C,#B08A3C);margin:0 0 12px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;font-weight:700;}',
    '.wx-auth-hd h4{margin:0 0 6px;font-size:16px;font-weight:600;color:#181818;}',
    '.wx-auth-hd p{margin:0;font-size:12px;color:#888;}',
    '.wx-scope{background:#fff;border-radius:10px;margin-bottom:14px;}',
    '.wx-scope-t{display:none;}',
    '.wx-scope-i{display:flex;align-items:center;justify-content:center;gap:0;min-height:64px;background:#F7F7F7;border-radius:10px;font-size:16px;color:#181818;padding:10px 14px;flex-wrap:wrap;}',
    '.wx-scope-i .wx-phone{font-weight:500;}',
    '.wx-scope-i .wx-last{width:100%;text-align:center;font-size:12px;color:#07C160;margin-top:4px;}',
    '.wx-scope-i .ic{display:none;}',
    '.wx-btns{display:flex;flex-direction:column;gap:0;}',
    '.wx-btn{width:100%;height:50px;border-radius:10px;border:0;font-size:16px;font-weight:500;cursor:pointer;margin-bottom:14px;}',
    '.wx-btn.primary{background:#F2F2F2;color:#181818;}',
    '.wx-btn.default{background:#F2F2F2;color:#181818;}',
    '.wx-btn.ghost{background:transparent;color:#576B95;font-size:15px;margin-bottom:0;height:40px;}',
    /* 「使用其它号码」→ 微信手机号一键登录页（整页，状态栏/胶囊仍悬浮在其上） */
    '.wx-phone-page{position:fixed;inset:0;z-index:99999;background:#F7F7F7;display:flex;flex-direction:column;animation:wx-page-in .2s ease-out;}',
    '@keyframes wx-page-in{from{opacity:0;transform:translateX(18px);}to{opacity:1;transform:translateX(0);}}',
    '.wx-ph-nav{height:72px;flex:none;display:flex;align-items:flex-end;justify-content:center;padding-bottom:10px;position:relative;}',
    '.wx-ph-back{position:absolute;left:12px;bottom:6px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;font-size:30px;line-height:1;color:#181818;cursor:pointer;}',
    '.wx-ph-title{font-size:17px;font-weight:600;color:#181818;line-height:1.2;}',
    '.wx-ph-body{flex:1;overflow:auto;padding:26px 22px calc(30px + env(safe-area-inset-bottom,34px));}',
    '.wx-ph-logo{width:56px;height:56px;border-radius:13px;background:linear-gradient(145deg,#C9A45C,#B08A3C);color:#fff;font-size:28px;font-weight:700;display:flex;align-items:center;justify-content:center;margin:0 auto 12px;}',
    '.wx-ph-app{text-align:center;font-size:17px;font-weight:600;color:#181818;margin-bottom:8px;}',
    '.wx-ph-desc{text-align:center;font-size:13px;color:#8A8A8A;line-height:1.6;margin-bottom:26px;}',
    '.wx-ph-card{background:#fff;border-radius:12px;padding:16px;margin-bottom:26px;}',
    '.wx-ph-label{font-size:12px;color:#9C968B;margin-bottom:8px;}',
    '.wx-ph-num{font-size:20px;color:#181818;font-weight:500;letter-spacing:.5px;}',
    '.wx-ph-btn{width:100%;height:48px;border:0;border-radius:10px;background:#07C160;color:#fff;font-size:16px;font-weight:600;cursor:pointer;}',
    '.wx-ph-btn:active{opacity:.88;}',
    '.wx-ph-agree{margin-top:14px;text-align:center;font-size:11px;color:#A0A0A0;line-height:1.6;}',
    /* 钱包只读概览：替代原「钱包首页」跳转，不提供充提操作 */
    '.wb-overlay{position:fixed;inset:0;z-index:100003;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:24px;}',
    '.wb-overlay-card{width:100%;max-width:300px;background:#fff;border-radius:16px;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.16);}',
    '.wb-overlay-title{font-size:16px;font-weight:600;color:#2A2723;margin-bottom:16px;}',
    '.wb-overlay-row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #F1EFEA;font-size:14px;color:#6B675E;}',
    '.wb-overlay-row b{font-size:16px;color:#2A2723;font-weight:600;}',
    '.wb-overlay-note{font-size:12px;color:#9C968B;line-height:1.6;margin:14px 0 18px;}',
    '.wb-overlay-ok{width:100%;height:42px;border:0;border-radius:9px;background:#B08A3C;color:#fff;font-size:15px;font-weight:600;cursor:pointer;}',

    /* === 5. 非首页顶部避让（页面自带 topbar / wb-head，不再额外插导航栏） === */
    /* 状态栏 4~36px + 胶囊行 40~72px → 顶部内容从 44px 起；右上操作区避让胶囊 */
    '[data-mini] body:not([data-tab="home"]) .page-header{padding-top:44px!important;}',
    '[data-mini] body:not([data-tab="home"]) .wb-head{padding-top:44px!important;}',
    '[data-mini] body:not([data-tab="home"]) .topbar{padding-top:44px!important;padding-right:96px!important;}',
    '[data-mini] body:not([data-tab="home"]) .ph-top{padding-right:96px!important;}',
    /* 发布助手（.topbar）与一句话发布（.be-top）原来只避让了右侧胶囊、没避让上方，
       返回圆钮正好画在状态栏时间底下、标题与时间同一行。这里补 44px 上边距。 */
    '[data-mini] body:not([data-tab="home"]) .be-top{padding-top:44px!important;padding-right:46px!important;}',
    /* 一句话发布右上角的「发布预览」眼睛：小程序里用不上（信息在编辑器内可见），
       隐藏掉，同时补一个等宽 36px 的占位，让标题的居中位置保持不变。 */
    '[data-mini] .be-top #btn-preview{display:none!important;}',
    '[data-mini] .be-top::after{content:"";flex:none;width:36px;height:36px;}',
    /* 二级页导航条（.navbar，86 个页面）：下移到状态栏下方，右侧避让胶囊。
       中心线对齐胶囊：胶囊固定 top:40 / height:32（占 40~72，中心线 56）；
       .navbar 高 50px，margin-top 取 31 → 占 31~81、中心线 56，与胶囊重合，
       返回箭头/标题/右侧操作图标都在 56 这条线上，与发现页/消息页顶栏同口径。
       （原 margin-top:44 → 中心 69，比胶囊低 13px，图标与胶囊错位。）
       右侧留白：胶囊 right:8 / 宽 78 → 左缘距屏边 86px；图标右端距屏边 96px，
       两者相距 10px，不再贴胶囊。 */
    '[data-mini] body:not([data-tab="home"]) .navbar{margin-top:31px!important;padding-right:96px!important;}',

    /* === 6. 通用：隐藏 App 的悬浮玻璃球相关 === */
    '[data-mini] .glass-orb,[data-mini] .orb-guide-tip,[data-mini] .back-to-top{display:none!important;}',

    /* === 7. 首页小程序化改造（参考体检类小程序的"照片头图 + 白纸盖住"结构） === */
    /* 顶部：只留 ENGCHAIN，登录入口与旧定位行隐藏（定位并入搜索框内） */
    '[data-mini] #home-auth-entry,[data-mini] .app-top .app-location{display:none!important;}',
    '[data-mini] .app-top{position:relative!important;z-index:2!important;justify-content:flex-start!important;padding-bottom:0!important;}',
    /* 搜索行下留 12px：滚动时内容/吸顶条滑上来不会与搜索框贴边 */
    '[data-mini] body[data-tab="home"] .app-top{padding-bottom:12px!important;}',

    /* 7.1 头图：工程照片只铺顶部约 1/3，滚动时不动（滚动发生在 .scroll 内） */
    '[data-mini] body[data-tab="home"] .phone::before{content:"";position:absolute!important;left:0;right:0;top:0;height:336px;background:url(assets/guide/hero-guide.jpg) center top / cover no-repeat;z-index:0;pointer-events:none;}',
    /* 照片顶部压一层极淡白雾，保证 ENGCHAIN 字标在浅色网格上仍可读 */
    '[data-mini] body[data-tab="home"] .phone::after{content:"";position:absolute!important;left:0;right:0;top:0;height:336px;background:linear-gradient(180deg,rgba(255,252,246,.90) 0%,rgba(255,252,246,.46) 20%,rgba(255,252,246,0) 46%,rgba(72,54,26,.08) 82%,rgba(72,54,26,.22) 100%);z-index:0;pointer-events:none;}',

    /* 7.2 搜索行：整条白框浮在照片上，左侧城市 + 定位图标，右侧放大镜（原位置不变） */
    '[data-mini] body[data-tab="home"] .mini-search-row{position:relative!important;z-index:2!important;padding:14px 16px 12px!important;margin:0!important;}',
    '[data-mini] body[data-tab="home"] .mini-search-row .brand-search{display:flex!important;align-items:center!important;width:100%!important;height:44px!important;background:#fff!important;border:0!important;border-radius:22px!important;padding:0 14px 0 0!important;box-shadow:0 6px 20px rgba(60,45,20,.13),0 1px 0 rgba(255,255,255,.9) inset!important;}',
    '[data-mini] body[data-tab="home"] .mini-search-row .brand-search:focus-visible{border:0!important;outline:none!important;}',
    '[data-mini] .mini-city{display:flex!important;align-items:center!important;gap:3px!important;flex:none!important;height:44px!important;padding:0 12px 0 15px!important;font-size:13px!important;font-weight:600!important;color:#3A3327!important;letter-spacing:.01em;white-space:nowrap;}',
    '[data-mini] .mini-city svg{width:13px!important;height:13px!important;stroke:#8A6A2C!important;flex:none!important;}',
    '[data-mini] .mini-city-sep{flex:none!important;width:1px!important;height:15px!important;background:rgba(120,100,70,.16)!important;}',
    '[data-mini] .mini-search-row .bs-seed{padding-left:12px!important;}',

    /* 7.3 白纸：照片不参与滚动（.phone::before 固定），白纸随内容滚动，向上盖过照片直到贴住顶栏。
       做法：.scroll 自身透明，内部第一块 .mini-home-hero 只占位（透出下方固定照片），
       其后才是白纸 .mini-home-sheet。滚动时白纸向上滑，照片静止，形成"白纸推走照片"的层叠关系。 */
    '[data-mini] body[data-tab="home"] .scroll{position:relative!important;z-index:1!important;background:transparent!important;border-radius:0!important;margin-top:0!important;box-shadow:none!important;padding-bottom:0!important;}',
    '[data-mini] .mini-home-hero{height:92px;flex:none;pointer-events:none;}',
    '[data-mini] .mini-home-sheet{position:relative;z-index:1;background:#fff;border-radius:28px 28px 0 0;box-shadow:0 -14px 36px rgba(60,45,20,.20),0 -1px 0 rgba(255,255,255,.85);padding-bottom:96px;}',
    '[data-mini] body[data-tab="home"] .home-kk{padding-top:20px!important;}',
    /* 资源/供需 tab：吸顶时与上方留 8px，文字不贴边；底色跟白纸一致，不留米灰色带。
       底部留 12px：二级胶囊下方与列表卡片之间留出呼吸带，下滑吸顶时卡片不紧贴胶囊。 */
    '[data-mini] .home-tabs{padding-top:8px!important;padding-bottom:12px!important;background:#fff!important;}',
    /* 一级：粗体大字 + 金色下划线；与二级胶囊形成明确层级 */
    '[data-mini] .home-tabs .seg{background:transparent!important;padding:0!important;gap:28px!important;border-bottom:0!important;margin:0 16px 8px!important;}',
    '[data-mini] .home-tabs .seg .seg-item{flex:0 1 auto!important;padding:0 0 8px!important;font-size:17px!important;font-weight:500!important;color:#9C968B!important;background:transparent!important;box-shadow:none!important;border-radius:0!important;position:relative!important;letter-spacing:.01em!important;}',
    '[data-mini] .home-tabs .seg .seg-item.active{color:#2A2723!important;font-weight:700!important;}',
    '[data-mini] .home-tabs .seg .seg-item.active::after{content:"";position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:22px;height:3px;border-radius:2px;background:#B08A3C;}',
    /* 二级：胶囊按钮组，选中实心底色；隐藏原型动态下划线，避免两级都靠线区分 */
    '[data-mini] .sub-ind{display:none!important;}',
    '[data-mini] .sub-scroll{padding-top:4px!important;padding-right:62px!important;scrollbar-width:none!important;-webkit-overflow-scrolling:touch!important;}',
    '[data-mini] .sub-fade{width:62px!important;background:linear-gradient(to right,rgba(255,255,255,0) 0%,rgba(255,255,255,1) 68%)!important;}',
    '[data-mini] .sub-more{right:0!important;display:flex!important;align-items:center!important;justify-content:flex-end!important;width:34px!important;min-width:34px!important;box-sizing:border-box!important;padding:0 16px 0 0!important;gap:0!important;font-size:0!important;line-height:0!important;}',
    '[data-mini] .sub-more::after{content:"";display:block;width:7px;height:7px;border-right:1.7px solid #B08A3C;border-bottom:1.7px solid #B08A3C;transform:rotate(-45deg);margin-top:-2px;}',
    '[data-mini] .sub-item{display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:4px!important;height:30px!important;padding:0 11px!important;margin-right:8px!important;border:0!important;border-radius:15px!important;background:#F1EFEA!important;color:#6B665D!important;font-size:12px!important;font-weight:500!important;line-height:1!important;vertical-align:middle!important;}',
    '[data-mini] .sub-item.active{background:#F7F0E2!important;color:#8A6A2C!important;font-weight:600!important;}',
    '[data-mini] .sub-item .sub-cnt{margin-left:0!important;color:inherit!important;opacity:.6!important;vertical-align:0!important;}',
    '[data-mini] .sub-item:last-of-type{margin-right:14px!important;}',

    /* === 8. 发现 / 消息 顶栏统一（左品牌 · 中标题 · 右侧操作）===
       胶囊固定为 top:40px / height:32px（占 40~72），中心线 56px。
       这里把两页顶栏行也做成 40~72、高 32px，三者中心线完全重合。
       发现页右侧＝刷新 + 搜索两枚，消息页本来只有搜索一枚，保持原样不加按钮；
       注意 .topbar 自身 x=16 / width=358（右缘 374），padding-right 按容器算：
       取 80 → 按钮右端 374-80=294，胶囊左缘 304，相距 10px，与二级页同口径。
       （写 92 实测按钮右端只到 282、离胶囊 22px，太靠左。）标题由 alignNavTitles 同步避让。 */
    '[data-mini] body[data-tab="message"] .page-header,[data-mini] body[data-tab="discover"] .page-header{padding-top:40px!important;}',
    '[data-mini] body[data-tab="message"] .topbar,[data-mini] body[data-tab="discover"] .topbar{position:relative!important;display:flex!important;grid-template-columns:none!important;align-items:center!important;justify-content:space-between!important;height:32px!important;min-height:32px!important;max-height:32px!important;padding:0 80px 0 0!important;margin:0!important;column-gap:0!important;}',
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

    /* === 8.5 二级页 navbar 操作图标统一（招商加盟/建企转让/人才交流/行业资讯等）===
       发现页/消息页的操作图标已统一为 30×30 圆形白底按钮 + 16px 描边图标，
       但这些二级页原型用的是裸 18px 图标（无圆底、大小不一），视觉不对齐。
       这里把二级页 .nav-right 内的操作图标统一成同一规格；
       左侧 .nav-back / .nav-home 是返回/回首页导航箭头，保留原样不动。 */
    '[data-mini] .navbar .nav-right{display:flex!important;align-items:center!important;gap:8px!important;}',
    '[data-mini] .navbar .nav-right .icon-btn,[data-mini] .navbar .nav-right .kefu-nav-btn{position:relative!important;width:30px!important;height:30px!important;min-width:30px!important;flex:none!important;border-radius:50%!important;padding:0!important;margin:0!important;display:flex!important;align-items:center!important;justify-content:center!important;background:rgba(255,255,255,.78)!important;border:1px solid rgba(120,100,70,.14)!important;box-shadow:0 1px 2px rgba(120,100,70,.06)!important;color:#2A2723!important;-webkit-tap-highlight-color:transparent;}',
    '[data-mini] .navbar .nav-right .icon-btn svg,[data-mini] .navbar .nav-right .kefu-nav-btn svg{width:16px!important;height:16px!important;stroke-width:1.8!important;}',
    '[data-mini] .navbar .nav-right .icon-btn::after,[data-mini] .navbar .nav-right .kefu-nav-btn::after{content:"";position:absolute;inset:-4px;border-radius:50%;}',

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
    '[data-mini] body[data-tab="me"] .wb-settings svg{width:16px!important;height:16px!important;stroke-width:1.8!important;}',
    /* === 9.6 钱包隐私：眼睛开关 + 默认隐藏态 ===
       隐藏态不再用 font-size:0（字宽塌陷 → 切换时布局变大变小，且 .dec 自带 15px 字号
       会把 ".00" 漏出来），改为「字形透明 + 原位铺圆点」：
       字符仍占原宽度，明文/遮蔽两态盒子尺寸完全一致，切换零位移；圆点用背景层
       铺满同一块区域，宽度随金额自然伸展，不会漏字也不会截断。 */
    '[data-mini] .mini-eye{flex:none;width:22px;height:22px;margin-left:2px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:#9C968B;align-self:center;position:relative;top:2px;transition:opacity .15s;}',
    '[data-mini] .mini-eye svg{width:17px;height:17px;stroke:currentColor;stroke-width:1.7;fill:none;stroke-linecap:round;stroke-linejoin:round;display:block;}',
    '[data-mini] .mini-eye:active{opacity:.5;}',
    '[data-mini] .mini-money-hidden .wb-balance .num,[data-mini] .mini-money-hidden .wb-pts-num{position:relative;color:transparent!important;}',
    '[data-mini] .mini-money-hidden .wb-balance .num::after,[data-mini] .mini-money-hidden .wb-pts-num::after{content:"";position:absolute;left:0;right:0;top:50%;height:9px;transform:translateY(-50%);background-image:radial-gradient(circle,#9C968B 3px,transparent 3.2px);background-size:11px 9px;background-repeat:space;pointer-events:none;}',
    /* 积分数字更小，圆点跟着缩小加密。用 repeat:space 而不是 repeat-x：
       space 只铺「完整」的圆点并按剩余空间均分，窄盒子（积分 0 → 11px）不会在右边缘留半个点 */
    '[data-mini] .mini-money-hidden .wb-pts-num::after{height:7px;background-image:radial-gradient(circle,#9C968B 1.6px,transparent 1.8px);background-size:5.5px 7px;background-repeat:space;}',
    /* 我的页顶部条：本页头部（.wb-head）在滚动容器内，滚动时内容会从状态栏/胶囊下方穿过；
       其他 Tab 的 .page-header 在滚动容器外，所以顶栏天然是固定的。这里补一条顶条，滚动后淡入。
       高度 = 胶囊底 72 + 12 下边距：胶囊不贴边，内容也在 84px 处断开，和别的页「顶栏 + 间距 + 内容」同口径。 */
    '[data-mini] .mini-me-topbar{position:fixed;left:0;right:0;top:0;height:calc(env(safe-area-inset-top,0px) + 84px);z-index:99990;pointer-events:none;opacity:0;transition:opacity .2s ease;background:var(--bg);box-shadow:0 1px 0 rgba(120,100,70,.07),0 6px 18px rgba(60,45,20,.05);}',
    '[data-mini] .mini-me-topbar.on{opacity:1;}',
    /* 我的页邀请横幅：统一收口到消息 tab，这里不再重复展示 */
    '[data-mini] body[data-tab="me"] #org-identity-bar .pf-banner{display:none!important;}',

    /* === 11. 「我的」页常用服务宫格：一行 4 格 + 去掉外层包裹 ===
       原型 #pf-quick-card 是 .wb-card.lg-card（白底/圆角/边框/阴影/内边距 + WebGL 玻璃层）。
       小程序里收成一行 4 格，包裹层彻底透明；玻璃 canvas 由 fixQuickGrid() 运行时摘除，
       因为库生成的节点类名不可预判，用 CSS 兜不住。 */
    '[data-mini] #pf-quick-card{background:transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important;padding:0!important;margin:0 0 10px!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;}',
    '[data-mini] #pf-quick-scroll.v12-tool-grid{grid-template-columns:repeat(4,1fr)!important;gap:14px 4px!important;}',
    '[data-mini] #pf-quick-scroll .tool-item{position:relative!important;}',

    /* === 12. 「全部」页五档状态（全部由 class 驱动，抗搜索/重绘冲刷）===
       h/d 不露出：!important 压住 filterFunctions() 的 item.style.display="" 复位，
       这正是原先「搜一下隐藏项就全部复活」的根因。
       l 置灰保留入口；g 红 App 角标引导；s 正常可用但清掉原型按身份渲染的灰锁与装饰角标。 */
    '[data-mini] .af-item.mini-af-hide,[data-mini] .af-item.mini-af-del{display:none!important;}',
    '[data-mini] .af-item.mini-af-locked{opacity:.45!important;cursor:not-allowed!important;}',
    '[data-mini] .af-item.mini-af-locked:hover,[data-mini] .af-item.mini-af-locked:active{transform:none!important;}',
    '[data-mini] .af-item.mini-af-clean .af-lock,[data-mini] .af-item.mini-af-clean .af-badge{display:none!important;}',
    '[data-mini] .af-group-title.mini-af-empty,[data-mini] .af-grid.mini-af-empty{display:none!important;}',
    /* 置灰项右下角统一灰锁，不用原型按身份着色的蓝/金锁 */
    '.mini-af-lock{position:absolute;bottom:-2px;right:-2px;width:16px;height:16px;border-radius:50%;background:#EDEAE3;border:1.5px solid rgba(120,110,95,.22);display:flex;align-items:center;justify-content:center;color:#9A9185;}',
    '.mini-af-lock svg{width:9px;height:9px;}',
    /* 「App 专享功能」总入口：从宫格撤掉后改放「全部」页置顶，作为唯一引导落点 */
    '.mini-af-banner{display:flex;align-items:center;gap:12px;margin:14px 2px 2px;padding:14px 16px;border-radius:14px;background:linear-gradient(135deg,#F7F0E2,#FBF7EC);border:1px solid rgba(176,138,60,.24);cursor:pointer;-webkit-tap-highlight-color:transparent;}',
    '.mini-af-banner .mab-ic{width:38px;height:38px;flex:none;border-radius:11px;background:linear-gradient(145deg,#B08A3C,#8A6A2C);display:flex;align-items:center;justify-content:center;color:#fff;font-size:16px;font-weight:700;}',
    '.mini-af-banner .mab-tx{flex:1;min-width:0;}',
    '.mini-af-banner .mab-t{font-size:14px;font-weight:600;color:#2A2723;}',
    '.mini-af-banner .mab-s{font-size:11px;color:#8A8275;margin-top:3px;line-height:1.5;}',
    '.mini-af-banner .mab-ar{flex:none;color:#B08A3C;font-size:18px;}',
    /* 液态玻璃库生成的 canvas / backdrop 不受卡片 CSS 控制，兜底隐藏 */
    '[data-mini] #pf-quick-card > *:not(#pf-quick-scroll){display:none!important;}',
    '[data-mini] .lg-backdrop,[data-mini] .lg-canvas{display:none!important;}',

    /* === 13. 「我的」页：钱包与业务统计拆成两张卡；最近浏览收口到「查看全部」 ===
       原型把 #pf-kpi-stats（收藏/发布/订单/分享）塞在钱包卡内、共用一条分隔线。
       小程序里钱包是脱敏只读、四数是业务统计，语义与合规属性都不同，运行时把
       stats 节点搬进独立 .wb-card，清掉卡内分隔线；原型 renderKPI() 仍按 id 重写
       innerHTML，移动 DOM 不影响。最近浏览卡不在「我的」页露出。 */
    '[data-mini] #mini-kpi-card{margin-top:10px;}',
    '[data-mini] #mini-kpi-card #pf-kpi-stats{margin-top:0!important;padding-top:0!important;border-top:0!important;}',
    '[data-mini] .mini-me-recent-hidden{display:none!important;}',

    /* === 14. 钱包卡：余额 / 积分由左右排版改为上下结构（金额在上、标签在下），左右两列 ===
       原型把「余额」标签、¥金额、「积分」标签+数字用 baseline 挤在同一行，视觉松散。
       运行时把 .wb-bal-line 重排为两个 .mini-wallet-cell：左列金额在上、「余额」在下；
       右列 .wb-points 用 column-reverse 让积分数字在上、「积分」在下。
       眼睛由 patchWalletPrivacy() 挂到标题「总资产」后，不在本行内，重排无需处理。
       只移动既有节点、不重建金额节点：renderKPI 按 #pf-wallet-balance /
       #pf-wallet-credits 更新文本、脱敏圆点 .num::after / .wb-pts-num::after、
       游客归零改 .int/.dec —— 移动 DOM 均不影响。 */
    '[data-mini] .wb-wallet-row{display:block!important;}',
    '[data-mini] .wb-bal-line{position:relative;display:grid!important;grid-template-columns:1fr 1fr!important;align-items:start!important;gap:0!important;width:100%!important;}',
    '[data-mini] .mini-wallet-cell{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0;padding:2px 0;}',
    '[data-mini] .mini-wallet-cell + .mini-wallet-cell{padding-left:20px;border-left:1px solid var(--wb-line);}',
    '[data-mini] .mini-wallet-val{display:flex;align-items:center;gap:4px;min-width:0;min-height:35px;}',
    '[data-mini] .mini-wallet-cell .wb-balance{line-height:1.15;}',
    '[data-mini] .mini-wallet-cell .wb-bal-label,[data-mini] .mini-wallet-cell .wb-pts-label{font-size:11px;font-weight:500;color:var(--wb-text-3);line-height:1.2;}',
    /* 积分数字比余额矮，若不拉齐数字行高，两列标签会错开约 11px；
       给两侧数字行同一 min-height，标签自然落在同一水平线上 */
    '[data-mini] .mini-wallet-cell .wb-pts-wrap{min-height:35px;display:flex;align-items:center;}',
    '[data-mini] .mini-wallet-cell .wb-points{display:flex;flex-direction:column-reverse;align-items:flex-start;gap:5px;margin-left:0;}',
    /* 眼睛挂在标题「总资产」文字后面，随标题排布，不再独立于数字行 */
    '[data-mini] .wb-card-title > .mini-eye{margin-left:1px;top:1px;flex:none;}',

    /* 「查看全部」页：最近浏览模块收进来后的直达入口（页顶，与 App 专享横幅并列） */
    '[data-mini] .mini-af-recent{display:flex;align-items:center;gap:12px;margin:10px 2px 2px;padding:12px 16px;border-radius:14px;background:#fff;border:1px solid #EBE7DE;cursor:pointer;-webkit-tap-highlight-color:transparent;}',
    '[data-mini] .mini-af-recent .mar-ic{width:34px;height:34px;flex:none;border-radius:10px;background:#F3F0E9;display:flex;align-items:center;justify-content:center;color:#8A6A2C;}',
    '[data-mini] .mini-af-recent .mar-ic svg{width:18px;height:18px;}',
    '[data-mini] .mini-af-recent .mar-tx{flex:1;min-width:0;}',
    '[data-mini] .mini-af-recent .mar-t{font-size:14px;font-weight:600;color:#2A2723;}',
    '[data-mini] .mini-af-recent .mar-s{font-size:11px;color:#8A8275;margin-top:3px;}',
    '[data-mini] .mini-af-recent .mar-ar{flex:none;color:#B08A3C;font-size:18px;}'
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
    /* v2.9.4：会员订阅页放开为 S 层（可访问只读展示 VIP/SVIP 档位与权益）；
       充值/提现/绑卡/发票/对公转账/支付方式仍为 G 层 App 专享。 */
    'pages/wallet/corp-transfer', 'pages/wallet/payment-method',
    'pages/wallet/index', 'pages/agency/', 'pages/vendor/', 'pages/circles/',
    'pages/demand-pool/', 'pages/platform/', 'pages/profile/delegates',
    'pages/profile/delegate-', 'pages/profile/my-jobs', 'pages/profile/org-members',
    'pages/profile/auth-partner'
  ];
  function isG(url) {
    if (!url) return false;
    var raw = String(url).split('?')[0].split('#')[0];
    /* 页内跳转大量使用相对写法：'../wallet/index.html'、'delegates.html'。
       原来只做字符串匹配，这类写法永远匹配不上 'pages/wallet/index' 这种带前缀的规则，
       于是「我的」页钱包卡、常用服务里几个 App 专享入口能直接点进去。
       这里先用当前页地址把 URL 绝对化，再同时拿原串和绝对路径去比对。 */
    var abs = raw;
    try { abs = new URL(raw, location.href).pathname; } catch (e) {}
    var cands = [raw, abs, abs.charAt(0) === '/' ? abs.slice(1) : abs];
    for (var i = 0; i < G_PREFIXES.length; i++) {
      for (var j = 0; j < cands.length; j++) {
        if (cands[j].indexOf(G_PREFIXES[i]) >= 0) return true;
      }
    }
    return false;
  }

  /* App 账号密码登录/注册页：小程序里不存在，统一由微信授权弹窗承接。
     同时匹配原始相对写法（../auth/login.html）与绝对化后的 pages/auth/login.html。 */
  function isAppLoginHref(v) {
    if (!v) return false;
    var raw = String(v).split('?')[0].split('#')[0];
    if (/pages\/auth\/(login|register)\.html/.test(raw)) return true;
    var abs = raw;
    try { abs = new URL(raw, location.href).pathname; } catch (e) {}
    return /pages\/auth\/(login|register)\.html/.test(abs);
  }

  /* ---------- 4. App 专享功能说明页（iframe 内） ----------
     合规改造：原「引导下载浮层 + 98 积分激励」已移除。
     新形态为一个有内容、可返回、无奖励的功能说明页：
       点击 G 层入口 → 进入说明页（陈述功能归属）→ 用户自主选择「打开 App」或「返回」。
     依据《微信小程序平台运营规范》5.20：不得利益诱导下载、不得强制下载后才能继续。 */
  function showFeaturePage(name, force) {
    if (document.querySelector('.mini-feature-page')) return;
    /* 用户主动点入口 → 每次都要有反馈。说明页是点击后的导航结果，不是自动弹窗，
       不存在微信"频繁提示"风险；原先的会话级节流（mini-feature-shown）会让
       第二次及之后点任何角标入口都毫无反应，属实测 bug，已移除。force 参数保留兼容。 */
    try { sessionStorage.removeItem('mini-feature-shown'); } catch (e) {}
    var feat = (name && String(name).trim()) ? String(name).trim() : '该功能';
    var root = document.createElement('div');
    root.className = 'mini-feature-page';
    root.style.cssText = 'position:fixed;inset:0;z-index:100002;background:#fff;display:flex;flex-direction:column;';
    root.innerHTML =
      '<div style="height:44px;display:flex;align-items:center;padding:0 16px;flex:none;border-bottom:1px solid #F0EEE8;">' +
        '<button class="mfp-back" style="width:32px;height:32px;border:0;background:none;color:#2A2723;font-size:20px;cursor:pointer;line-height:32px;">‹</button>' +
        '<span style="flex:1;text-align:center;font-size:15px;font-weight:600;color:#2A2723;margin-right:32px;">功能说明</span>' +
      '</div>' +
      '<div style="flex:1;overflow-y:auto;padding:28px 24px;">' +
        '<div style="width:60px;height:60px;border-radius:16px;background:linear-gradient(145deg,#B08A3C,#8A6A2C);margin:0 auto 16px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:26px;font-weight:700;">工</div>' +
        '<h4 style="margin:0 0 8px;text-align:center;font-size:19px;font-weight:600;color:#181818;">' + feat + '</h4>' +
        '<p style="margin:0 0 24px;text-align:center;font-size:13px;color:#969187;">App 端专享功能</p>' +
        '<div style="border-top:1px solid #F0EEE8;padding-top:20px;">' +
          '<div style="font-size:14px;font-weight:600;color:#2A2723;margin-bottom:12px;">功能说明</div>' +
          '<p style="font-size:13px;line-height:1.8;color:#6B675E;margin:0 0 18px;">「' + feat + '」需在工程链 App 中使用，以获得完整的操作流程与更稳定的服务体验。您可返回小程序继续浏览其他内容。</p>' +
          '<div style="display:flex;flex-direction:column;gap:12px;">' +
            '<div style="display:flex;align-items:flex-start;gap:10px;font-size:13px;color:#4A4A4A;line-height:1.6;"><span style="width:6px;height:6px;border-radius:50%;background:#B08A3C;margin-top:7px;flex:none;"></span>完整的操作与管理能力</div>' +
            '<div style="display:flex;align-items:flex-start;gap:10px;font-size:13px;color:#4A4A4A;line-height:1.6;"><span style="width:6px;height:6px;border-radius:50%;background:#B08A3C;margin-top:7px;flex:none;"></span>更稳定的服务体验</div>' +
            '<div style="display:flex;align-items:flex-start;gap:10px;font-size:13px;color:#4A4A4A;line-height:1.6;"><span style="width:6px;height:6px;border-radius:50%;background:#B08A3C;margin-top:7px;flex:none;"></span>持续的功能更新与专属权益</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div style="flex:none;padding:16px 24px calc(20px + env(safe-area-inset-bottom,0px));border-top:1px solid #F0EEE8;display:flex;flex-direction:column;gap:10px;">' +
        '<button class="mfp-open" style="width:100%;height:44px;border:1px solid #B08A3C;border-radius:8px;background:#fff;color:#8A6A2C;font-size:15px;font-weight:600;cursor:pointer;">打开 App</button>' +
        '<button class="mfp-back2" style="width:100%;height:44px;border:0;border-radius:8px;background:#F5F3EE;color:#6B675E;font-size:14px;cursor:pointer;">返回小程序</button>' +
        '<div style="text-align:center;font-size:10px;color:#B0ABA2;margin-top:4px;">演示版本 · 页面内容为模拟展示</div>' +
      '</div>';
    document.body.appendChild(root);
    function close() { if (root.parentNode) root.parentNode.removeChild(root); }
    root.querySelector('.mfp-back').addEventListener('click', close);
    root.querySelector('.mfp-back2').addEventListener('click', close);
    root.querySelector('.mfp-open').addEventListener('click', function () {
      var btn = root.querySelector('.mfp-open');
      btn.textContent = '正在唤起…';
      btn.disabled = true;
      setTimeout(function () {
        btn.textContent = '未检测到 App，返回小程序继续浏览';
        btn.disabled = false;
      }, 1200);
    });
  }
  /* 兼容入口：preview.html 顶部「演示下载引导」按钮与对外 API 仍可调用，
     但统一落到功能说明页，不再出现下载浮层与积分奖励文案。 */
  function showDownloadSheet() { showFeaturePage('App 专享功能', true); }

  /* 钱包只读概览：余额/积分可见，但不提供充值、提现等资金操作。
     原型的钱包首页是 App 专享；这里只把「看一眼」留在小程序，不触碰支付合规红线。 */
  function showWalletOverview() {
    if (document.querySelector('.wb-overlay')) return;
    var bal = ((document.getElementById('pf-wallet-balance') || {}).textContent || '0.00').trim();
    var pts = ((document.getElementById('pf-wallet-credits') || {}).textContent || '0').trim();
    var ov = document.createElement('div');
    ov.className = 'wb-overlay';
    ov.innerHTML =
      '<div class="wb-overlay-card">' +
        '<div class="wb-overlay-title">我的钱包</div>' +
        '<div class="wb-overlay-row"><span>余额</span><b>¥' + bal + '</b></div>' +
        '<div class="wb-overlay-row"><span>积分</span><b>' + pts + '</b></div>' +
        '<div class="wb-overlay-note">当前页面仅展示余额信息。充值、提现及资金管理需在工程链 App 内完成。</div>' +
        '<button class="wb-overlay-ok">知道了</button>' +
      '</div>';
    document.body.appendChild(ov);
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    ov.querySelector('.wb-overlay-ok').addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
  }

  /* 微信手机号一键登录页：由授权弹窗的「使用其它号码」进入。
     页面形态对齐微信 getPhoneNumber 授权页：应用图标 + 手机号 + 一键登录按钮。
     点「手机号一键登录」才完成授权并登录，返回则回到原授权弹窗。 */
  function showPhoneAuthPage() {
    if (document.querySelector('.wx-phone-page')) return;
    var page = document.createElement('div');
    page.className = 'wx-phone-page';
    page.innerHTML =
      '<div class="wx-ph-nav">' +
        '<span class="wx-ph-back" id="wx-ph-back">‹</span>' +
        '<span class="wx-ph-title">手机号授权</span>' +
      '</div>' +
      '<div class="wx-ph-body">' +
        '<div class="wx-ph-logo">工</div>' +
        '<div class="wx-ph-app">工程链</div>' +
        '<div class="wx-ph-desc">申请获取你的手机号，用于一键登录</div>' +
        '<div class="wx-ph-card">' +
          '<div class="wx-ph-label">手机号</div>' +
          '<div class="wx-ph-num">138****8888</div>' +
        '</div>' +
        '<button class="wx-ph-btn" id="wx-ph-login">手机号一键登录</button>' +
        '<div class="wx-ph-agree">登录即表示同意《用户服务协议》和《隐私政策》</div>' +
      '</div>';
    document.body.appendChild(page);
    function close() { if (page.parentNode) page.parentNode.removeChild(page); }
    page.querySelector('#wx-ph-back').addEventListener('click', function () {
      close();
      setTimeout(function () { showWxAuth('phone'); }, 60);
    });
    page.querySelector('#wx-ph-login').addEventListener('click', function () {
      grantMiniAuth();
    });
  }
  /* 从点击事件里取功能名，供各拦截点传入说明页 */
  function labelOf(e) {
    var t = e && e.target;
    if (!t || !t.closest) return '';
    var el = t.closest('.kk-item, .tool-item, .af-item, .home-channel, .link-card, button, a');
    if (!el) return '';
    var lb = el.querySelector('.kk-label, .tool-label');
    return ((lb || el).textContent || '').trim();
  }
  var spinCss = document.createElement('style');
  spinCss.textContent = '@keyframes spin{to{transform:rotate(360deg);}}';
  document.head.appendChild(spinCss);

  /* ---------- 4.9 游客态身份显示同步 ----------
     原型 renderHeader() 优先读 UI.state.user，而 DataBus.logout 不清这个字段，
     于是退出后虽然 loggedIn=false / status=guest，名字仍显示上一账号；
     KPI 也按全量数据计算，游客不应看到。这里在注入层统一纠正，原型源码零改动。 */
  function syncIdentityView() {
    if (!document.body || document.body.getAttribute('data-tab') !== 'me') return;
    var guest = false, st = {};
    try { st = (window.UI && UI.state) ? UI.state.get() : {}; } catch (e) {}
    try {
      guest = (window.DataBus && DataBus.isGuest && DataBus.isGuest()) ||
        st.loggedIn === false || st.status === 'guest';
    } catch (e) {}
    var nameEl = document.getElementById('pf-username');
    if (nameEl) nameEl.textContent = guest ? '游客' : (st.user || (st.loggedIn ? '工程用户' : '游客'));
    if (!guest) return;
    /* 数字动画 animateNum 有 600ms 过渡，这里立即置零后还要在 init 里延迟补两次 */
    var ids = ['pf-kpi-fav', 'pf-kpi-pub', 'pf-kpi-order'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.textContent = '0';
    }
    var fourth = document.querySelector('#pf-kpi-stats .wb-stat:last-child .wb-stat-num');
    if (fourth) fourth.textContent = '0';
    var badges = document.getElementById('pf-badges');
    if (badges) badges.innerHTML = '';
  }

  /* 授权成功统一入口：底部弹窗点手机号、一键登录页点按钮都走这里。
     用演示主账号 u1 完成登录，不跳 App 登录页、不填验证码。 */
  function grantMiniAuth() {
    var pg = document.querySelector('.wx-phone-page');
    if (pg && pg.parentNode) pg.parentNode.removeChild(pg);
    var mask = document.querySelector('.wx-mask');
    if (mask && mask.parentNode) mask.parentNode.removeChild(mask);
    /* 若授权是从游客门控（GuestGate）点进来的，授权成功后要把门控层收掉；
       replace 模式原页内容已被清空，必须重载才能看到登录后的内容。 */
    var gate = document.querySelector('.gg');
    /* 「我的」页授权成功后重载一次，让原型按登录态重新渲染身份/KPI；
       否则页面会停留在游客显示（名字仍为「游客」、数字为 0）。 */
    var onMePage = !!(document.body && document.body.getAttribute('data-tab') === 'me');
    var needReload = onMePage || !!(gate && gate.classList.contains('gg--screen'));
    if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
    try { sessionStorage.setItem('mini-auth-dismissed', '1'); } catch (e) {}
    try {
      if (window.DataBus && DataBus.login) DataBus.login('u1');
    } catch (e) {}
    if (window.UI && UI.toast) UI.toast('登录成功', 'ok');
    if (typeof window.refreshMiniMe === 'function') window.refreshMiniMe();
    if (needReload) setTimeout(function () { try { location.reload(); } catch (e) {} }, 200);
  }

  /* ---------- 5. 微信手机号授权弹窗（对齐 getPhoneNumber 系统样式） ----------
     首次进入默认游客态 → 底部弹此授权框：
       点手机号（允许）→ 跳原型登录页，走验证码登录；
       点「不允许」→ 保持游客，我的页显示游客，本次会话不再自动弹。 */
  function showWxAuth(mode) {
    if (document.querySelector('.wx-mask')) return;
    /* 授权弹窗是小程序系统样式，不能再压着原型自己的 sheet（页面预览/登录引导） */
    try { if (window.UI && UI.closeSheet) UI.closeSheet(); } catch (e) {}
    var mask = document.createElement('div');
    mask.className = 'wx-mask';
    mask.innerHTML =
      '<div class="wx-auth">' +
        '<div class="wx-auth-hd">' +
          '<div class="wx-appico">工</div>' +
          '<h4>工程链申请获取并验证你的手机号</h4>' +
          '<p>用户登录，</p>' +
        '</div>' +
        '<div class="wx-scope">' +
          '<div class="wx-scope-t">申请获取以下权限</div>' +
          '<div class="wx-scope-i">' +
            '<span class="wx-phone">183****1526</span>' +
            '<span class="wx-last">上次提供</span>' +
          '</div>' +
        '</div>' +
        '<div class="wx-btns">' +
          '<button class="wx-btn primary" id="wx-allow">183****1526</button>' +
          '<button class="wx-btn default" id="wx-deny">不允许</button>' +
          '<button class="wx-btn ghost" id="wx-other">使用其它号码</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(mask);
    function close() { if (mask.parentNode) mask.parentNode.removeChild(mask); }
    /* 点手机号 = 微信授权成功 = 直接登录；「使用其它号码」= 进入微信一键登录页，不直接登录。 */
    mask.querySelector('#wx-allow').addEventListener('click', grantMiniAuth);
    mask.querySelector('#wx-other').addEventListener('click', function () {
      close();
      showPhoneAuthPage();
    });
    /* 不允许：保持游客态，本次加载不再弹（刷新父页或退出账号会重新弹） */
    mask.querySelector('#wx-deny').addEventListener('click', function () {
      close();
      try { sessionStorage.setItem('mini-auth-dismissed', '1'); } catch (e) {}
      try { if (window.DataBus && DataBus.isGuest && !DataBus.isGuest()) DataBus.logout(); } catch (e) {}
      if (window.UI && UI.toast) UI.toast('已以游客身份浏览', 'ok');
      /* 原型 renderHeader 读 st.user 残留旧账号名，这里立刻纠正为游客态 */
      syncIdentityView();
      if (typeof window.refreshMiniMe === 'function') window.refreshMiniMe();
    });
    mask.addEventListener('click', function (e) { if (e.target === mask) close(); });
  }

  /* ---------- 5.5 首访登录门禁：默认游客 → 底部弹手机号授权 ---------- */
  function autoLoginGate() {
    /* 只在首页/页面本体加载时跑一次；登录页本身不弹（否则死循环） */
    if (/pages\/auth\/(login|register)\.html/.test(location.href)) return;
    var dismissed = false, logged = false;
    try { dismissed = sessionStorage.getItem('mini-auth-dismissed') === '1'; } catch (e) {}
    try {
      var st = (window.UI && UI.state) ? UI.state.get() : {};
      logged = !!st.loggedIn;
    } catch (e) {}
    if (logged || dismissed) return;
    /* 强制游客态：把原型默认的已登录账号（u1 等）清掉 */
    window.__miniAutoGating = true;
    try {
      if (window.DataBus && DataBus.isGuest && !DataBus.isGuest()) DataBus.logout();
    } catch (e) {}
    setTimeout(function () { window.__miniAutoGating = false; }, 100);
    /* 等页面渲染稳定后再弹，避免遮挡注入过程 */
    setTimeout(function () {
      var stillDismissed = false;
      try { stillDismissed = sessionStorage.getItem('mini-auth-dismissed') === '1'; } catch (e) {}
      if (!stillDismissed) showWxAuth('phone');
    }, 500);
  }
  /* 退出账号（DataBus.logout 广播 engchain:login，detail.id='u7'）→ 清标记，
     下次页面加载会重新弹授权。登录成功则写标记，避免已登录还弹。 */
  try {
    window.addEventListener('engchain:login', function (e) {
      var d = (e && e.detail) || {};
      if (d.id === 'u7') {
        try { sessionStorage.removeItem('mini-auth-dismissed'); } catch (err) {}
        /* 用户主动退出 → 当前页直接重新弹授权；autoLoginGate 自己清游客态时不重复弹 */
        if (!window.__miniAutoGating) setTimeout(function () { showWxAuth('phone'); }, 400);
      } else if (d.id) {
        try { sessionStorage.setItem('mini-auth-dismissed', '1'); } catch (err) {}
      }
      syncIdentityView();
    });
  } catch (e) {}

  /* ---------- 6. 拦截登录入口 ---------- */
  /* 首页顶部的「未登录」小胶囊（#home-auth-entry）在小程序版是隐藏的（见样式表第 124 行），
     小程序不设 App 那套登录入口，注册统一走微信授权弹窗。
     这里原来还给它挂了微信登录按钮和点击事件——挂在一个永远看不见的元素上，属于死代码，已移除。 */
  function patchLogin() {
    if (document.documentElement.__miniLoginBound) return;
    document.documentElement.__miniLoginBound = true;

    /* 1) 所有指向 App 登录/注册页的入口，一律改弹微信手机号授权。
       覆盖 <a href>、GuestGate 的 .gg-btn、以及内联 onclick 里的 location.href。 */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && isAppLoginHref(a.getAttribute('href'))) {
        e.preventDefault(); e.stopPropagation();
        showWxAuth('profile'); return;
      }
      var el = e.target.closest && e.target.closest('button,[onclick]');
      if (el && !a) {
        var oc = el.getAttribute('onclick') || '';
        if (isAppLoginHref(oc)) { e.preventDefault(); e.stopPropagation(); showWxAuth('profile'); return; }
      }
      /* 3) 登录动作按钮：原型的 sheet / 弹窗按钮用 addEventListener 写 location.href，
         没有 href 也没有内联 onclick，上面两条捞不到。按文案兜底，避免旧登录页被渲染。 */
      var cta = e.target.closest && e.target.closest('button,.n-btn,.n-link,.gg-btn,.d-ok,.cta-action');
      if (cta && !a && !cta.closest('.wx-mask,.wx-phone-page')) {
        var txt = (cta.textContent || '').replace(/[›>\s]/g, '');
        if (/^(立即登录|去登录|登录|注册新账号|登录后查看|登录\/注册|立即注册)$/.test(txt)) {
          e.preventDefault(); e.stopPropagation(); showWxAuth('profile');
        }
      }
    }, true);

    /* 2) 「退出登录」：原型 window.logout 会跳 App 登录页。
       小程序语义改为：退出 → 游客态 → 回到「我的」页 → 重新弹微信授权。 */
    window.logout = function () {
      function doExit() {
        try {
          if (window.DataBus && DataBus.logout) {
            DataBus.logout();
          } else if (window.UI && UI.state) {
            /* 账号安全页未引入 databus.js，这里按 DataBus.logout 的口径补齐游客快照，
               避免 member / 企业身份等字段残留到下一页。 */
            UI.state.set({
              loggedIn: false, status: 'guest', member: false,
              demoOverride: null, displayOrgId: null, currentOrgId: null,
              orgRole: '', orgName: '', company: ''
            });
          }
        } catch (e) {}
        /* 与父页面冷启动口径一致：清掉授权标记，回到「我的」页后重弹授权 */
        try { sessionStorage.removeItem('mini-auth-dismissed'); } catch (e) {}
        try { sessionStorage.removeItem('mini-feature-shown'); } catch (e) {}
        location.href = ROOT + 'pages/profile/index.html';
      }
      if (!window.UI || !UI.dialog) { doExit(); return; }
      UI.dialog({
        title: '退出登录',
        text: '确定要退出当前账号？退出后将返回「我的」页并以游客身份浏览。',
        ok: '退出', cancel: '取消', danger: true,
        onOk: doExit
      });
    };
  }

  /* ---------- 6.2 登录 UI 全局收口 ----------
     消息页等页面在捕获阶段先用 openNoticePreview() 把链接渲染成「页面预览」弹窗，
     注入层的授权弹窗晚一步注册，结果两个一起出现（预览里还是 App 登录页）。
     这里把预览/登录 sheet 的入口统一改道：凡是 App 登录/注册页，不再渲染旧页面，
     只弹微信授权；已有 sheet 一并收起。 */
  function patchLoginUI() {
    if (document.documentElement.__miniLoginUIBound) return;
    document.documentElement.__miniLoginUIBound = true;
    ['openPagePreview', 'openNoticePreview'].forEach(function (key) {
      var orig = window[key];
      if (typeof orig !== 'function') return;
      window[key] = function (href) {
        if (isAppLoginHref(href)) {
          try { if (window.UI && UI.closeSheet) UI.closeSheet(); } catch (e) {}
          showWxAuth('profile');
          return;
        }
        return orig.apply(window, arguments);
      };
    });
    /* 「我的」页游客受限功能：原型先弹「登录/注册」sheet 再跳登录页，
       小程序里直接弹微信授权，不留旧 sheet。 */
    if (typeof window.requireLoginSheet === 'function') {
      window.requireLoginSheet = function () { showWxAuth('profile'); };
    }
    /* 会员/身份入口：游客态原本跳 App 登录页 */
    if (typeof window.openMember === 'function') {
      var origMember = window.openMember;
      window.openMember = function () {
        var st = {};
        try { st = (window.UI && UI.state) ? UI.state.get() : {}; } catch (e) {}
        if (!st.loggedIn || st.status === 'guest') { showWxAuth('profile'); return; }
        return origMember.apply(window, arguments);
      };
    }
  }

  /* ---------- 6.5 注册引导入口：直接弹微信授权，不经过 App 登录页 ----------
     两处都是原型自带的"注册即送 50 积分"引导，文案说注册，却跳 App 的
     login.html（账号密码登录）。小程序里登录/注册统一走微信授权，这里拦截：
       a) 首页游客态状态横幅（含「立即注册」、onclick 跳 login.html）
       b) 营销卡片 register-guide（我的页小旗帜「去查看」/ 首页大卡「立即注册」）
     注意排除卡片右上的关闭按钮，否则用户想关掉卡片也会被弹授权。 */
  function patchRegisterEntries() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      // 关闭按钮：放行给原型自己处理
      if (t.closest('.promo-close')) return;

      var isBanner = false, isCard = false;
      // a) 首页状态横幅：#home-status-banner 内、文案含「立即注册」的块
      var banner = t.closest('#home-status-banner > div');
      if (banner && /立即注册/.test(banner.textContent || '')) isBanner = true;
      // b) 营销卡片 register-guide（大卡 / 小旗帜）
      var card = t.closest('.promo-card[data-id="register-guide"]');
      if (card) isCard = true;

      if (isBanner || isCard) {
        e.preventDefault();
        e.stopPropagation();
        showWxAuth('profile');
      }
    }, true);
  }

  /* ---------- 6.55 我的页：钱包隐私（游客余额兜底 + 金额隐藏开关） ---------- */
  function patchWalletPrivacy() {
    if (document.body.getAttribute('data-tab') !== 'me') return;
    var line = document.querySelector('.wb-bal-line');
    if (!line) return;

    // 游客态余额兜底：与积分一致，未登录一律 0.00，杜绝读到上一账号残留
    function forceGuestZero() {
      var guest = false;
      try {
        guest = (window.DataBus && DataBus.isGuest && DataBus.isGuest()) ||
          !!(window.UI && UI.state && UI.state.get() && UI.state.get().loggedIn === false);
      } catch (e) {}
      if (!guest) return;
      var num = document.querySelector('#pf-wallet-balance');
      if (!num) return;
      var intEl = num.querySelector('.int'), decEl = num.querySelector('.dec');
      if (intEl && intEl.textContent !== '0') intEl.textContent = '0';
      if (decEl && decEl.textContent !== '.00') decEl.textContent = '.00';
    }
    forceGuestZero();
    // 钱包是异步渲染的身份数据，延迟再兜两次，防止后续渲染覆盖
    setTimeout(forceGuestZero, 800);
    setTimeout(forceGuestZero, 1600);

    // 标题改名：原型「我的钱包」→「总资产」（用户要求）。运行时只替换文本节点，
    // 保留前置钱包图标 svg；幂等（文本已改则 replace 不到，不会重复）。
    var wcard = line.closest ? line.closest('.wb-card') : null;
    var title = wcard ? wcard.querySelector('.wb-card-title') : null;
    if (title) {
      for (var ti = 0; ti < title.childNodes.length; ti++) {
        var tn = title.childNodes[ti];
        if (tn.nodeType === 3 && tn.nodeValue && tn.nodeValue.indexOf('我的钱包') >= 0) {
          tn.nodeValue = tn.nodeValue.replace('我的钱包', '总资产');
        }
      }
    }

    // 眼睛开关：默认隐藏（闭眼），点击切换明文 / 圆点。眼睛挂在标题「总资产」
    // 文字后面（用户要求），故幂等按标题找；不再按 .wb-bal-line 找，否则移出后
    // 重绘会误判为未注入而重复创建。
    if (title && title.querySelector('.mini-eye')) return;

    var ICON_OPEN = '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
    var ICON_OFF = '<svg viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M10.6 5.2A9.9 9.9 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.1 4.2"/><path d="M6.3 6.5C3.5 8.4 2 12 2 12s3.5 7 10 7a10.5 10.5 0 0 0 4.4-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

    var eye = document.createElement('span');
    eye.className = 'mini-eye';
    eye.setAttribute('role', 'button');
    eye.innerHTML = ICON_OFF;
    function syncEye(hidden) {
      eye.innerHTML = hidden ? ICON_OFF : ICON_OPEN;
      eye.setAttribute('aria-label', hidden ? '显示金额' : '隐藏金额');
    }
    // 默认闭眼：进入页面一律遮蔽
    document.body.classList.add('mini-money-hidden');
    syncEye(true);
    eye.addEventListener('click', function (e) {
      e.stopPropagation(); e.preventDefault();
      syncEye(document.body.classList.toggle('mini-money-hidden'));
    });
    // 钱包整行有点击（查看详情），这里断掉按下事件，避免点眼睛触发跳转/涟漪
    ['pointerdown', 'mousedown', 'touchstart'].forEach(function (t) {
      eye.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
    });
    // 挂到标题文字后面（「总资产 👁」），不再留在数字行
    if (title) title.appendChild(eye);
    else line.appendChild(eye);
  }

  /* ---------- 6.55b 钱包卡：余额 / 积分由左右排版改为上下结构 ----------
     用户示意：数字在上、标签在下，左右两列
         123        123213
         余额        积分
     原型把「余额」标签、¥金额、「积分」标签+数字用 baseline 挤在同一行，视觉松散。
     这里把 .wb-bal-line 重排为两个 .mini-wallet-cell：
       左列 = 金额(+眼睛) 在上 / 「余额」标签在下；
       右列 = .wb-points 用 column-reverse，让积分数字在上 / 「积分」标签在下。
     只移动既有节点、不重建金额节点：renderKPI 按 #pf-wallet-balance /
     #pf-wallet-credits 更新文本、脱敏圆点 ::after、游客归零改 .int/.dec 全部保持。
     必须在 patchWalletPrivacy() 之后调用（眼睛注入到 line），幂等 + 身份重绘后补跑。 */
  function refineWalletRow() {
    if (document.body.getAttribute('data-tab') !== 'me') return;
    var line = document.querySelector('.wb-bal-line');
    if (!line || line.querySelector('.mini-wallet-cell')) return;
    var label = line.querySelector('.wb-bal-label');
    var bal = line.querySelector('.wb-balance');
    var pts = line.querySelector('.wb-points');
    if (!label || !bal || !pts) return;

    var left = document.createElement('div');
    left.className = 'mini-wallet-cell mini-wallet-left';
    var valWrap = document.createElement('div');
    valWrap.className = 'mini-wallet-val';
    valWrap.appendChild(bal);
    left.appendChild(valWrap);
    left.appendChild(label);

    var right = document.createElement('div');
    right.className = 'mini-wallet-cell mini-wallet-right';
    right.appendChild(pts);

    line.textContent = '';
    line.appendChild(left);
    line.appendChild(right);
  }

  /* ---------- 6.6 底部 tabBar 中间发布入口 ----------
     原型把发布做成了悬浮玻璃球并排在 tabbar 外，适配层隐藏了它，只剩 4 个 tab。
     这里在 tabbar 中央补一个凸起圆形按钮，指向原型的信息发布页。 */
  function injectPublishTab() {
    var shell = document.querySelector('.app-nav-shell');
    if (!shell || shell.querySelector('.mini-publish-tab')) return;
    var root = window.__ROOT__ || '../';
    var a = document.createElement('a');
    a.className = 'mini-publish-tab';
    a.href = root + 'pages/publish/index.html';
    a.setAttribute('aria-label', '发布供需');
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>';
    shell.appendChild(a);
  }

  /* ---------- 6.56 我的页：滚动后顶栏淡入（让胶囊区看起来是固定的） ---------- */
  function patchMeTopbar() {
    if (document.body.getAttribute('data-tab') !== 'me') return;
    var sc = document.querySelector('.profile-page');
    if (!sc) return;
    var bar = document.querySelector('.mini-me-topbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'mini-me-topbar';
      document.body.appendChild(bar);
    }
    if (sc.__miniTopbarBound) return;
    sc.__miniTopbarBound = true;
    var tick = function () {
      bar.classList.toggle('on', sc.scrollTop > 6);
    };
    sc.addEventListener('scroll', tick, { passive: true });
    tick();
  }

  /* ---------- 7. 拦截 G 层跳转（a 点击 + location.href） ---------- */
  function patchGLinks() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a) {
        var href = a.getAttribute('href') || '';
        if (/^https?:|^tel:|^javascript:|^#/.test(href)) return;
        if (isG(href)) { e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return; }
      }
      /* button[onclick="location.href='...'"] 型 G 层入口：location.href= 赋值
         不受 assign/replace 劫持，只能在捕获阶段按目标地址吃掉。
         「查看详情」放开后钱包页变为可达，其内「充余额/提现/支付方式/发票」
         正是这种写法，若不兜住会真跳进资金页（含首充营销文案），因此统一
         收口到 App 专享说明页，保持「资金操作 App 专享」口径不倒退。
         排除指向钱包首页自身的跳转，避免误伤「查看详情」。 */
      if (!a) {
        var btn = e.target.closest && e.target.closest('button[onclick]');
        if (btn && !btn.closest('[data-dev]')) {
          var oc = btn.getAttribute('onclick') || '';
          var m = oc.match(/location\.href\s*=\s*['"]([^'"]+)['"]/);
          if (m && isG(m[1]) && !/(^|\/)index\.html/.test(m[1])) {
            e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return;
          }
        }
      }
      // 无 href 但 data-action / onclick 触发的 G 层入口（通过文案/类名判断）
      // 注意：[data-dev] 是「开发中」占位入口，由页面自身弹 Toast，这里不拦截
      var el = e.target.closest && e.target.closest('[data-action],button');
      if (el && !a && !el.closest('[data-dev]')) {
        var label = (el.textContent || '').trim();
        /* 只收首页金刚区剩下的真 App 专享入口。
           客服入口已从首页移除并收敛到「我的 → 设置」，不在此表内。 */
        var gWords = ['工程圈子', '供需广场', '委托服务'];
        for (var i = 0; i < gWords.length; i++) {
          if (label.indexOf(gWords[i]) >= 0) { e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return; }
        }
      }
    }, true);

    // 劫持 location.assign / location.replace（覆盖 JS 跳转，避免直接改 href 造成递归）
    try {
      var origAssign = window.location.assign.bind(window.location);
      var origReplace = window.location.replace.bind(window.location);
      window.location.assign = function (v) {
        if (isAppLoginHref(v)) { showWxAuth('profile'); return; }
        if (isG(v)) { showFeaturePage('该功能'); return; }
        return origAssign(v);
      };
      window.location.replace = function (v) {
        if (isAppLoginHref(v)) { showWxAuth('profile'); return; }
        if (isG(v)) { showFeaturePage('该功能'); return; }
        return origReplace(v);
      };
    } catch (e) {
      // 覆盖失败时靠点击拦截已覆盖大部分场景
    }
  }

  /* ---------- 7.5 补齐内联 onclick 跳转的 App 专享入口 ----------
     有些入口不是 <a href>，而是 <div onclick="location.href='delegates.html'">：
     「我的」页钱包卡（整行 / 查看详情 / 充值）、常用服务里的我的委托/分销中心/
     发票管理/我的招聘/企业成员。location.href = 赋值没法被劫持（Location.href 不可重定义），
     只能在捕获阶段先把点击吃掉，早于元素自带的内联 onclick 执行。 */
  function patchLeakEntries() {
    if (document.documentElement.__miniLeakBound) return;
    document.documentElement.__miniLeakBound = true;
    var TOOL_G = ['我的委托', '分销中心', '发票管理', '我的招聘', '企业成员'];
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      /* 眼睛开关自己的点击交给 patchWalletPrivacy，捕获阶段不要抢 */
      if (t.closest('.mini-eye')) return;

      /* (1) 「我的」页钱包卡：充值 → App 专享说明（按钮已在 removeUnfitEntries 隐藏，
         这里保留兜底）。「查看详情」/余额整行不再弹只读概览，也不走
         pfWalletAction 的游客登录引导，直接进钱包页（用户要求「可访问」）：
         location.href= 赋值不受 assign/replace 劫持，父级 preview 的 G 名单
         也不含 pages/wallet/index，故能真正进页。游客态由钱包页自身的
         guest-gate 承接，资金入口仍由 G 层拦截收口，合规口径不倒退。
         其余卡片上的「查看详情/查看全部/送达设置」是普通功能，本就放行。 */
      if (t.closest('.wb-btn')) {
        e.preventDefault(); e.stopPropagation(); showFeaturePage('充值'); return;
      }
      var wcard = t.closest('.wb-card');
      if (wcard && wcard.querySelector('.wb-wallet-row') &&
          t.closest('.wb-wallet-row, .wb-card-more')) {
        e.preventDefault(); e.stopPropagation();
        location.href = '../wallet/index.html';
        return;
      }

      /* (2) 常用服务里 5 个指向 App 专享页的项 */
      var ti = t.closest('.tool-item');
      if (ti) {
        var lb = ti.querySelector('.tool-label');
        var name = ((lb || ti).textContent || '').trim();
        for (var i = 0; i < TOOL_G.length; i++) {
          if (name.indexOf(TOOL_G[i]) >= 0) { e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return; }
        }
      }

      /* (2b) 全部功能页（我的 → 查看全部）的功能矩阵：41 项按五档收敛后，
         点击行为统一由 data-mini-af 决定，不再用散落的 AF_G 名单。
         g / l → 拦下并弹说明页；s → 自己接管跳转，绕过原型 stateOf() 的
         登录/实名门控（否则游客点「我的订单」会弹 App 登录页，破坏全身份一致）；
         h / d 已被 class 隐藏，点不到。 */
      var af = t.closest && t.closest('.af-item');
      if (af) {
        var st = af.getAttribute('data-mini-af');
        if (st === 'g' || st === 'l') {
          e.preventDefault(); e.stopPropagation();
          var aflb = af.querySelector('.af-label');
          showFeaturePage(aflb ? aflb.textContent.trim() : '该功能');
          return;
        }
        if (st === 's') {
          var to = af.getAttribute('data-mini-href');
          if (to) { e.preventDefault(); e.stopPropagation(); location.href = to; return; }
        }
      }

      /* (2c) 我的页顶部「团队」统计：企业身份下显示，点进去是企业成员管理(G)。
             其余三项收藏/发布/订单是 S 层，放行。 */
      var kpi = t.closest && t.closest('[onclick]');
      if (kpi && (kpi.getAttribute('onclick') || '').indexOf("pfKpiJump('team')") >= 0) {
        e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return;
      }

      /* (2d) 省代卡：省代身份下整卡与「查看详情」都指向省代工作台(G，
             pfAgentEnter → workbenchHref → province-agent/uni/pages/home.html) */
      if (t.closest && t.closest('.wb-agent-hero, .agent-more')) {
        e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return;
      }

      /* (2e) 三张交叉推荐卡：建企买卖/招聘/资质招商页都指向服务广场(G) */
      if (t.closest && t.closest('.cross-sell-card')) {
        e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return;
      }

      /* (2f) 招聘页右上的「我的招聘」圆钮：onclick = location.href='../profile/my-jobs.html'(G) */
      if (t.closest && t.closest('#navMyJobs')) {
        e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return;
      }

      /* (2g) 一句话发布成功弹窗的「回服务广场」：动态按钮，bind 到 location.href='../agency/index.html'(G) */
      if (t.closest && t.closest('#suc-plaza')) {
        e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return;
      }

      /* (2h) 解锁支付失败后的「去充值」弹窗：
             标题「余额不足」→ wallet/recharge(G)，要拦；
             标题「积分不足」→ wallet/credits(S)，积分购买入口保留，必须放行。
             三个来源（detail.js / apply-resume.js / delegates.js）文案一致，按 d-title 文本判定。 */
      var ok = t.closest && t.closest('.d-ok');
      if (ok) {
        var box = ok.closest('.modal-overlay');
        var ttl = box && box.querySelector('.d-title');
        var titleText = ttl ? (ttl.textContent || '') : '';
        if (titleText.indexOf('余额不足') >= 0) {
          e.preventDefault(); e.stopPropagation(); showFeaturePage(labelOf(e)); return;
        }
      }

      /* (3) 详细类发布：editor.html 是详细类编辑器（简要类走 brief-editor.html）。
         文档口径是「选择详细类时触发引导浮层」，不能等填完表单再拦。 */
      var a = t.closest('a[href]');
      if (a) {
        var h = a.getAttribute('href') || '';
        if (/publish\/editor\.html/.test(h)) {
          e.preventDefault(); e.stopPropagation();
          /* 发布助手的确认卡挂了一个 5 秒自动跳转，一并掐掉，否则说明页下面页面自己会溜进去 */
          try { clearTimeout(window.goTimer); } catch (err) {}
          showFeaturePage(labelOf(e) || '详细类发布'); return;
        }
      }
    }, true);
  }

  /* ---------- 7.6 详细类发布门禁（类型选择器） ----------
     发布类型弹窗是全产品唯一的类型选择交互，选到详细类时走它自己的 onPick 回调拦下，
     不进入 editor.html。简要类照常放行。 */
  function patchPublishGate() {
    var S = window.PublishTypeSheet;
    if (!S || typeof S.open !== 'function' || S.__miniGated) return;
    S.__miniGated = true;
    var origOpen = S.open;
    S.open = function (opts) {
      var o = opts || {};
      var origPick = o.onPick;
      o.onPick = function (href, k) {
        var t = window.PUBLISH_TYPES && window.PUBLISH_TYPES[k];
        if (t && t.detailLevel === 'detail') {
          setTimeout(function () { showFeaturePage('详细类发布'); }, 0);  // 等底部弹窗收起，再压功能说明页
          return false;                       // false = 调用方接管导航，这里就是不导航
        }
        return origPick ? origPick(href, k) : undefined;
      };
      return origOpen.call(S, o);
    };
  }

  /* ---------- 8. G 层入口加角标 ---------- */
  function tagGEntries() {
    var items = document.querySelectorAll('.kk-item, .home-channel, .tool-item, .af-item');
    /* 全部功能页里 App 专享的 data-id（与 patchLeakEntries 的 AF_G 保持一致） */
    var AF_G = ['wallet', 'invoice', 'member', 'upgrades', 'delegate', 'agency-plaza',
      'my-jobs', 'org-members', 'dist', 'uni-workbench', 'pay-method'];
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      /* 「查看全部」页完全由 8.6 五档模块接管，跳过旧 AF_G 角标逻辑 */
      if (el.classList.contains('af-item') && el.hasAttribute('data-mini-af')) continue;
      if (el.querySelector('.mini-g-tag')) continue;
      /* 常用服务里带数字角标的项（如「我的招聘」的待处理数）已经被红点占位，
         再叠一枚 App 角标会糊在一起，这一项只靠点击拦截，不加角标。 */
      if (el.classList.contains('tool-item') && el.querySelector('.tool-badge')) continue;
      var lb = el.querySelector('.kk-label, .tool-label');
      var label = ((lb || el).textContent || '').trim();
      var href = el.getAttribute('href') || '';
      /* 首页金刚区用入口名判定；常用服务项名不带「服务」二字，单独一张表 */
      var gWords = ['工程圈子', '供需广场', '委托服务', '企业服务'];
      var toolGWords = ['我的委托', '分销中心', '发票管理', '我的招聘', '企业成员'];
      var isGEntry = isG(href)
        || gWords.some(function (w) { return label.indexOf(w) >= 0; })
        || (el.classList.contains('tool-item') && toolGWords.some(function (w) { return label.indexOf(w) >= 0; }))
        || (el.classList.contains('af-item') && AF_G.indexOf(el.getAttribute('data-id')) >= 0);
      if (isGEntry) {
        var tag = document.createElement('span');
        tag.className = 'mini-g-tag';
        tag.textContent = 'App';
        el.appendChild(tag);
      }
    }
  }

  /* ---------- 8.5 移除小程序层面不必要的入口（第二档，27 页对应） ----------
     原则：这些能力（省代工作台 / 分销返佣 / 资金操作 / 发票）在微信生态里
     要么有合规风险（多级分销、资金敏感），要么频次极低（企业财务），
     因此连「功能说明页」都不给——直接从界面隐藏，用户看不到、点不到。
     只做 display:none，不删 DOM 节点，避免原型自身脚本报错。 */
  var REMOVE_TOOL = ['分销中心', '发票管理', '企业成员'];       /* 常用服务：保留我的委托/我的招聘 */
  var REMOVE_AF = ['wallet', 'invoice', 'member', 'upgrades', 'dist', 'uni-workbench', 'pay-method']; /* 全部功能页：保留 delegate/agency-plaza/my-jobs/org-members */
  function hideEl(el) {
    if (!el) return;
    try { el.style.setProperty('display', 'none', 'important'); } catch (e) { el.style.display = 'none'; }
  }
  function removeUnfitEntries() {
    /* (1) 我的页钱包：保留余额/积分区的只读展示，只隐藏「充值」按钮。
         余额行不再整块隐藏，眼睛开关因此可见可用；资金操作仍为 App 专享。 */
    var wallet = document.querySelectorAll('.wb-wallet-row .wb-btn');
    for (var i = 0; i < wallet.length; i++) hideEl(wallet[i]);
    /* (2) 省代卡：整卡 + 查看详情 */
    var agent = document.querySelectorAll('.wb-agent-hero, .agent-more');
    for (var j = 0; j < agent.length; j++) hideEl(agent[j]);
    /* (3) 常用服务里的分销/发票/企业成员 */
    var tools = document.querySelectorAll('.tool-item');
    for (var k = 0; k < tools.length; k++) {
      var lb = tools[k].querySelector('.tool-label');
      var nm = ((lb || tools[k]).textContent || '').trim();
      for (var m = 0; m < REMOVE_TOOL.length; m++) {
        if (nm.indexOf(REMOVE_TOOL[m]) >= 0) { hideEl(tools[k]); break; }
      }
    }
    /* (4) 全部功能页的隐藏项改由 8.6 的 mini-af-hide class 统一处理（抗搜索重绘）。
       这里不再写 inline style，避免 filterFunctions() 把隐藏项复活。 */
    /* (5) 三张交叉推荐卡（指向服务广场，属弱化功能，直接不出现） */
    var cross = document.querySelectorAll('.cross-sell-card');
    for (var p = 0; p < cross.length; p++) hideEl(cross[p]);
  }

  /* ========================================================================
     8.6 「查看全部」页：41 项五档收敛
     ------------------------------------------------------------------------
     方式 A：原型 10 分组骨架不动，注入层按 data-id 打状态。
       s 正常可用  —— 小程序里真正可浏览的轻操作/静态页，清掉原型按身份加的灰锁与装饰角标
       g 角标引导  —— 红「App」角标，点击弹功能说明页；看起来该能用、需要解释为什么不能用
       l 置灰保留  —— 入口仍展示但置灰不可进业务页，点击给说明页；一眼就是 App 重身份能力
       h 隐藏      —— 资金/虚拟付费/分销/省代/发票/B 端后台，合规红线，不露出
       d 删除      —— 重复项、空壳设置、演示假数据、内部后台，不露出
     实现要点：全部用 class 驱动（CSS 带 !important），绝不用 inline style.display，
     否则原型 filterFunctions() 的 item.style.display="" 会把隐藏项全部复活（实测漏洞）。
     renderAll() 整体重写 #af-groups 会冲掉 class，用 MutationObserver 在重绘后重打。
     ======================================================================== */
  var AF_STATE = {
    /* 交易服务 */
    'orders':'s',        'wallet':'h',      'invoice':'h',     'refund':'s',
    'member':'h',        'upgrades':'h',    'match':'d',       'delegate':'g',
    /* 内容管理（history 收进页顶「最近浏览」入口，矩阵里不再重复露出） */
    'pub-records':'g',   'pub-center':'s',  'fav':'s',         'history':'d',
    'industry':'d',
    /* 市场与服务 */
    'trade':'s',         'personnel':'s',   'agency-plaza':'g','franchise':'s',
    /* 人才服务 */
    'resume':'d',        'my-applies':'s',  'my-jobs':'g',
    /* 认证入驻 */
    'auth-center':'g',   'auth-realname':'l','auth-pro':'l',   'auth-partner':'d',
    'auth-ent':'l',      'auth-entry':'l',  'org-members':'h',
    /* 消息互动 */
    'message':'d',       'feedback':'s',
    /* 分销与邀请 */
    'dist':'h',          'share':'d',       'uni-workbench':'h',
    /* 钱包与积分 */
    'credits':'s',       'pay-method':'h',
    /* 平台治理 */
    'platform-dash':'d',
    /* 系统设置 */
    'guide':'s',         'general':'s',     'security':'h',    'notify':'s',
    'help':'s',          'about':'s'
  };

  /* s 档跳转地址（相对 pages/profile/），与 all-functions.html 的 GROUPS 逐项一致。
     由注入层自己接管跳转，绕过原型 openOrGuide → requireLogin / guideDialog 的
     App 登录与实名门控，保证「任何身份点进去都能看到内容」。 */
  var AF_HREF = {
    'orders':'../order/index.html',      'refund':'../refund/index.html',
    'pub-center':'../publish/index.html','fav':'../favorite/index.html',
    'history':'history.html',            'trade':'../trade/index.html',
    'personnel':'../personnel/index.html','franchise':'../franchise/index.html',
    'my-applies':'my-applies.html',      'feedback':'../help/feedback.html',
    'credits':'../wallet/credits.html',  'guide':'../guide/index.html',
    'general':'general-setting.html',    'notify':'notify.html',
    'help':'../help/index.html',         'about':'about.html'
  };

  function afVisible(item) {
    if (item.classList.contains('mini-af-hide') || item.classList.contains('mini-af-del')) return false;
    return item.style.display !== 'none';
  }

  /* 分组：空组连标题一起隐藏，计数改成真实可见数 */
  function refreshAFGroups(withCount) {
    var host = document.getElementById('af-groups');
    if (!host) return;
    var titles = host.querySelectorAll('.af-group-title');
    var grids = host.querySelectorAll('.af-grid');
    for (var i = 0; i < grids.length; i++) {
      var items = grids[i].querySelectorAll('.af-item');
      var visible = 0;
      for (var j = 0; j < items.length; j++) { if (afVisible(items[j])) visible++; }
      if (visible === 0) {
        grids[i].classList.add('mini-af-empty');
        if (titles[i]) titles[i].classList.add('mini-af-empty');
      } else {
        grids[i].classList.remove('mini-af-empty');
        if (titles[i]) titles[i].classList.remove('mini-af-empty');
      }
      if (withCount && titles[i]) {
        var cnt = titles[i].querySelector('.af-group-count');
        if (cnt) cnt.textContent = visible + '项';
      }
    }
  }

  /* 给每个 .af-item 打档位标记；幂等，可被反复调用 */
  function applyAllFunctionStates() {
    var host = document.getElementById('af-groups');
    if (!host) return;
    var items = host.querySelectorAll('.af-item');
    if (!items.length) return;
    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      var id = el.getAttribute('data-id') || '';
      var st = AF_STATE[id] || 's';
      /* 清掉原型按身份渲染的灰锁 / ¥ / 耳麦 / 绿勾，避免与红 App 角标叠成双角标 */
      el.classList.remove('locked');
      var deco = el.querySelectorAll('.af-lock, .af-badge');
      for (var d = 0; d < deco.length; d++) {
        if (deco[d].parentNode) deco[d].parentNode.removeChild(deco[d]);
      }
      el.classList.add('mini-af-clean');
      el.classList.remove('mini-af-hide', 'mini-af-del', 'mini-af-locked');
      var oldTag = el.querySelector('.mini-g-tag');
      if (oldTag && oldTag.parentNode) oldTag.parentNode.removeChild(oldTag);
      var oldLock = el.querySelector('.mini-af-lock');
      if (oldLock && oldLock.parentNode) oldLock.parentNode.removeChild(oldLock);
      el.setAttribute('data-mini-af', st);
      var href = AF_HREF[id];
      if (href) el.setAttribute('data-mini-href', href);
      if (st === 'h') el.classList.add('mini-af-hide');
      else if (st === 'd') el.classList.add('mini-af-del');
      else if (st === 'l') {
        el.classList.add('mini-af-locked');
        var ic = el.querySelector('.af-icon') || el;
        var lk = document.createElement('span');
        lk.className = 'mini-af-lock';
        lk.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
        ic.appendChild(lk);
      } else if (st === 'g') {
        var tag = document.createElement('span');
        tag.className = 'mini-g-tag';
        tag.textContent = 'App';
        el.appendChild(tag);
      }
    }
    refreshAFGroups(true);
  }

  /* 「App 专享功能」总入口：从「我的」宫格撤掉后，移到「查看全部」页置顶，
     作为唯一引导落点；不放下截按钮/二维码/外链（合规）。 */
  function injectAFBanner() {
    var host = document.getElementById('af-groups');
    if (!host || !host.parentNode) return;
    if (document.getElementById('mini-af-banner')) return;
    var b = document.createElement('div');
    b.className = 'mini-af-banner';
    b.id = 'mini-af-banner';
    b.innerHTML =
      '<span class="mab-ic">工</span>' +
      '<span class="mab-tx"><span class="mab-t">App 专享功能</span>' +
      '<span class="mab-s">认证、发布、招聘、委托等完整能力在工程链 App 中提供</span></span>' +
      '<span class="mab-ar">›</span>';
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      showFeaturePage('App 专享功能', true);
    }, true);
    host.parentNode.insertBefore(b, host);
  }

  /* 包装原型搜索：它会写 item.style.display，但隐藏档是 class !important，
     不会被复活；随后重算分组显隐，避免空组标题在搜索时冒出来。 */
  function wrapAFFilter() {
    if (typeof window.filterFunctions !== 'function' || window.filterFunctions.__miniWrapped) return;
    var orig = window.filterFunctions;
    var wrapped = function () {
      orig.apply(this, arguments);
      refreshAFGroups(false);
    };
    wrapped.__miniWrapped = true;
    window.filterFunctions = wrapped;
  }

  /* renderAll() 会 host.innerHTML=... 整体重绘，class 全丢。
     只在出现「未打标」的 .af-item 时才重打，避免自己打标时触发的 childList 造成死循环。 */
  function watchAllFunctions() {
    var host = document.getElementById('af-groups');
    if (!host || host.__miniAFWatched) return;
    host.__miniAFWatched = true;
    var pending = false;
    var mo = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () {
        pending = false;
        var untagged = host.querySelector('.af-item:not([data-mini-af])');
        if (untagged) applyAllFunctionStates();
        else refreshAFGroups(false);
        injectAFBanner();
        injectRecentEntry();
      }, 0);
    });
    mo.observe(host, { childList: true, subtree: true });
  }

  function initAllFunctions() {
    if (!document.getElementById('af-groups')) return;
    applyAllFunctionStates();
    injectAFBanner();
    injectRecentEntry();
    wrapAFFilter();
    watchAllFunctions();
  }

  /* ========================================================================
     8.7 「我的」页常用服务宫格：一行 4 格 + 去掉外层包裹
     ------------------------------------------------------------------------
     用户确认：前三格 = 我的订单 / 发布中心 / 退款售后，第 4 格 = 查看全部。
     前三格不受 QuickConfig.visibleIds 的身份过滤影响（那两个动态项才是），
     但原型 renderQuick() 会按身份/配置整体重写 grid，且 QuickConfig.clean()
     会把 auth-center 恒必选补回 → 光改配置必变 5 格。
     因此注入层直接重写 grid.innerHTML，并用 MutationObserver 抗重绘。
     订单/发布中心与「查看全部」页里同名项行为完全一致：直接跳业务页，
     不再弹只读概览（原先宫格弹窗、全部页能进页，同一功能两套行为）。
     业务页的游客 + 实名双重门控由 patchQuickPages() 事后摘除，保证全身份一致。
     ======================================================================== */
  var QUICK_4 = [
    { id: 'orders',     n: '01', label: '我的订单', href: '../order/index.html' },
    { id: 'pub-center', n: '12', label: '发布中心', href: '../publish/index.html' },
    { id: 'refund',     n: '04', label: '退款售后', href: '../refund/index.html' },
    { id: 'all',                 label: '查看全部', href: 'all-functions.html', nav: true }
  ];

  function stripQuickGlass() {
    var card = document.getElementById('pf-quick-card');
    if (!card) return;
    /* 液态玻璃库会在卡片内插 canvas / backdrop 层，CSS 只能压背景压不住这层，
       直接把除 grid 外的子节点摘掉 */
    for (var i = card.children.length - 1; i >= 0; i--) {
      var c = card.children[i];
      if (c.id !== 'pf-quick-scroll') {
        try { card.removeChild(c); } catch (e) {}
      }
    }
    if (card.getAttribute('data-liquid-glass')) card.setAttribute('data-liquid-glass', 'off');
  }

  function fixQuickGrid() {
    var grid = document.getElementById('pf-quick-scroll');
    if (!grid) return;
    var all = grid.querySelectorAll('.tool-item');
    var own = grid.querySelectorAll('.tool-item[data-mini-quick]');
    if (own.length === 4 && all.length === 4) { stripQuickGlass(); return; }
    var html = QUICK_4.map(function (it) {
      var inner;
      if (it.nav) {
        inner = '<div class="tool-icon has-svg">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><use href="#i-grid"/></svg>' +
          '</div>';
      } else {
        var icStyle = '--af-ic:url(../../assets/af-icons/liquid-glass/icon-' + it.n + '-light.png);'
                    + '--af-ic-dark:url(../../assets/af-icons/liquid-glass/icon-' + it.n + '-dark.png);';
        inner = '<div class="tool-icon" style="' + icStyle + '"></div>';
      }
      return '<div class="tool-item" data-mini-quick="' + it.id + '">' +
        inner + '<span class="tool-label">' + it.label + '</span></div>';
    }).join('');
    grid.innerHTML = html;
    var nodes = grid.querySelectorAll('.tool-item[data-mini-quick]');
    for (var i = 0; i < nodes.length; i++) {
      (function (node, cfg) {
        node.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          if (cfg.href) location.href = cfg.href;
        }, true);
      })(nodes[i], QUICK_4[i]);
    }
    stripQuickGlass();
  }

  function wrapQuickRender() {
    if (typeof window.renderQuick !== 'function' || window.renderQuick.__miniWrapped) return;
    var orig = window.renderQuick;
    var wrapped = function () {
      orig.apply(this, arguments);
      setTimeout(fixQuickGrid, 0);
    };
    wrapped.__miniWrapped = true;
    window.renderQuick = wrapped;
  }

  function watchQuickGrid() {
    var grid = document.getElementById('pf-quick-scroll');
    if (!grid || grid.__miniQuickWatched) return;
    grid.__miniQuickWatched = true;
    var pending = false;
    var mo = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () {
        pending = false;
        var own = grid.querySelectorAll('.tool-item[data-mini-quick]');
        if (own.length !== 4) fixQuickGrid();
        else stripQuickGlass();
        /* 身份切换常与 renderKPI 同时发生，顺带保证拆卡、钱包上下结构与最近浏览隐藏不被冲掉。
           原型重绘 .wb-bal-line 会丢掉眼睛，故先补眼睛再重排，顺序不能反。 */
        splitMeWallet();
        hideRecentCard();
        patchWalletPrivacy();
        refineWalletRow();
      }, 0);
    });
    mo.observe(grid, { childList: true });
  }

  function initQuickGrid() {
    if (!document.getElementById('pf-quick-scroll')) return;
    fixQuickGrid();
    wrapQuickRender();
    watchQuickGrid();
  }

  /* ========================================================================
     8.7.5 「我的」页：钱包卡拆分 + 最近浏览模块收口
     ------------------------------------------------------------------------
     1) 原型把 #pf-kpi-stats（收藏/发布/订单/分享）塞在「我的钱包」卡内，
        用一条 border-top 连着余额行。小程序里钱包是脱敏只读的资金信息，
        四数是业务统计，两者性质不同，运行时把 stats 搬进独立 .wb-card，
        与钱包卡彻底拆开；renderKPI() 按 id 重写 innerHTML，移动节点不影响。
     2) 「最近浏览」卡不再在「我的」页下方展示，功能收进「查看全部」页，
        由 injectRecentEntry() 生成唯一直达入口。隐藏用 class 而非 inline
        style，避免身份重绘把显示状态冲掉。
     ======================================================================== */
  function splitMeWallet() {
    var stats = document.getElementById('pf-kpi-stats');
    if (!stats) return;
    var own = document.getElementById('mini-kpi-card');
    /* 身份重绘若把整张钱包卡重建，新卡会残留而 stats 回到钱包卡内 → 重新搬运 */
    if (own && own.querySelector('#pf-kpi-stats')) return;
    if (own && own.parentNode) own.parentNode.removeChild(own);
    var walletCard = stats.closest ? stats.closest('.wb-card') : null;
    if (!walletCard || !walletCard.querySelector('.wb-wallet-row')) return;
    stats.removeAttribute('style');   /* 去掉卡内分隔线的内联样式 */
    var card = document.createElement('div');
    card.className = 'wb-card';
    card.id = 'mini-kpi-card';
    /* 不设标题与图标，只留四个数字 */
    card.appendChild(stats);
    if (walletCard.parentNode) walletCard.parentNode.insertBefore(card, walletCard.nextSibling);
  }

  function hideRecentCard() {
    var host = document.getElementById('pf-history');
    if (!host) return;
    var card = host.closest ? host.closest('.wb-card') : null;
    if (card) card.classList.add('mini-me-recent-hidden');
  }

  /* 「查看全部」页：最近浏览收进来后的唯一入口，点击直接进 history.html。
     放在「App 专享功能」横幅下方；矩阵里的 history 项仍是功能索引，两者不冲突。
     用捕获阶段 + id 幂等，renderAll() 重绘 host 不会冲掉 host 外的兄弟节点。 */
  function injectRecentEntry() {
    var host = document.getElementById('af-groups');
    if (!host || !host.parentNode || document.getElementById('mini-af-recent')) return;
    var b = document.createElement('div');
    b.className = 'mini-af-recent';
    b.id = 'mini-af-recent';
    b.innerHTML =
      '<span class="mar-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg></span>' +
      '<span class="mar-tx"><span class="mar-t">最近浏览</span>' +
      '<span class="mar-s">查看全部浏览记录</span></span>' +
      '<span class="mar-ar">›</span>';
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      location.href = 'history.html';
    }, true);
    var banner = document.getElementById('mini-af-banner');
    if (banner && banner.parentNode) banner.parentNode.insertBefore(b, banner.nextSibling);
    else host.parentNode.insertBefore(b, host);
  }

  /* ========================================================================
     8.8 前三格相关业务页：门控降级（全身份一致）
     ------------------------------------------------------------------------
     宫格现在直接进业务页（与「查看全部」页一致），tabBar 中间「+」也指向
     publish/index.html。原型这两页有游客登录门控、实名门控、
     「注册即送 50 积分」诱导文案，登录但非实名的身份会看到拦路页。
     这里事后把门控摘掉、恢复主内容，并把订单空态改成中性文案。
     ======================================================================== */
  function patchQuickPages() {
    var p = location.pathname;
    if (/pages\/publish\/index\.html/.test(p)) {
      var ggs = document.querySelectorAll('.gg');
      for (var i = 0; i < ggs.length; i++) {
        if (ggs[i].parentNode) ggs[i].parentNode.removeChild(ggs[i]);
      }
      var gates = ['pub-gate-login', 'pub-gate-realname'];
      for (var j = 0; j < gates.length; j++) {
        var g = document.getElementById(gates[j]);
        if (g) g.style.display = 'none';
      }
      var content = document.getElementById('pub-content');
      if (content) content.style.display = '';
    }
    if (/pages\/order\/index\.html/.test(p)) {
      var empty = document.getElementById('order-empty');
      if (empty && /登录后查看订单/.test(empty.textContent || '')) {
        empty.innerHTML = '<div class="empty-state">' +
          '<div class="e-title">暂无订单</div>' +
          '<div class="e-desc">小程序提供只读浏览，完整订单管理请在工程链 App 中查看</div></div>';
      }
      var loginBtn = empty && empty.querySelector('a[href*="auth/login"]');
      if (loginBtn && loginBtn.parentNode) loginBtn.parentNode.removeChild(loginBtn);
    }
  }

  /* ---------- 9. 首页小程序化改造 ---------- */
  /* ---------- 9.5 首页主视觉轮播：4 张真实项目图，自动 + 触摸 + 指示点 ----------
     原型 home.html 自带一套轮播脚本，但当时只有 1 张卡片，定时器每 4.5s 把 transform
     写回第 0 张。这里直接替换 track / dots 节点：旧节点连同原型的定时器与事件一起脱离
     DOM，新节点由本函数全权控制，避免两套逻辑互相把对方切走。 */
  function patchHeroCarousel() {
    var box = document.querySelector('.hero-carousel.home-hero');
    if (!box) return;
    var slides = [
      {
        id: '1001', img: 'assets/hero/network.jpg', pos: 'center',
        tag: '重点项目 · 成都', title: '成都天府新区商业综合体',
        meta: '商品混凝土 C30/C40 · 需方直连 · 已平台核验',
        price: '¥135万', unit: '预算'
      },
      {
        id: '1004', img: 'assets/covers/cover-labor-scaffold.jpg', pos: '68% center',
        tag: '劳务供应 · 成都', title: '钢筋工木工劳务班组',
        meta: '钢筋工 / 木工 / 混凝土工 · 持证可进场',
        price: '可进场', unit: '劳务'
      },
      {
        id: '1003', img: 'assets/covers/cover-equipment-crane.jpg', pos: 'center',
        tag: '设备租赁 · 成都', title: '盘扣式脚手架钢管租赁',
        meta: '西南自营仓库 · 现货两万吨 · 可租可售',
        price: '¥0.32', unit: '吨/天'
      },
      {
        id: '1002', img: 'assets/hero/project-sunset.jpg', pos: 'center',
        tag: '材料采购 · 重庆', title: '重庆江津区市政道路护栏',
        meta: '波形梁护栏 · 热镀锌国标 · 询价中',
        price: '¥28.6万', unit: '预算'
      }
    ];
    var arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
    var track = document.createElement('div');
    track.className = 'hc-track';
    track.setAttribute('data-swipe-ignore', '');
    track.innerHTML = slides.map(function (s) {
      return '<a href="pages/supply/detail.html?id=' + s.id + '" class="hero-card hc-slide project-feature home-hc" ' +
        'style="background-image:url(' + s.img + ');background-position:' + s.pos + '" ' +
        'aria-label="' + s.title + '，点击查看详情">' +
        '<div class="hh-body">' +
        '<span class="hh-tag">' + s.tag + '</span>' +
        '<h3 class="hh-title">' + s.title + '</h3>' +
        '<p class="hh-meta">' + s.meta + '</p>' +
        '<div class="hh-bottom">' +
        '<span class="hh-price">' + s.price + '<span class="unit">' + s.unit + '</span></span>' +
        '<span class="hh-cta">查看详情' + arrow + '</span>' +
        '</div></div></a>';
    }).join('');

    var dots = document.createElement('div');
    dots.className = 'hc-dots';
    var dotEls = slides.map(function () {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'hc-dot';
      dots.appendChild(b);
      return b;
    });

    var oldTrack = box.querySelector('.hc-track');
    var oldDots = box.querySelector('.hc-dots');
    if (oldTrack && oldTrack.parentNode) oldTrack.parentNode.removeChild(oldTrack);
    if (oldDots && oldDots.parentNode) oldDots.parentNode.removeChild(oldDots);
    box.insertBefore(track, box.firstChild);
    box.appendChild(dots);

    var n = slides.length, idx = 0, timer = null;
    function go(x) {
      idx = (x + n) % n;
      track.style.transform = 'translateX(-' + (idx * 100) + '%)';
      for (var i = 0; i < n; i++) dotEls[i].classList.toggle('active', i === idx);
    }
    function play() {
      if (timer) clearInterval(timer);
      timer = setInterval(function () { go(idx + 1); }, 4500);
    }
    for (var i = 0; i < n; i++) {
      (function (j) {
        dotEls[j].addEventListener('click', function () { go(j); play(); });
      })(i);
    }
    var sx = 0, dx = 0, dragging = false, moved = false;
    track.addEventListener('touchstart', function (e) {
      dragging = true; moved = false; sx = e.touches[0].clientX; dx = 0;
      if (timer) clearInterval(timer);
      track.style.transition = 'none';
    }, { passive: true });
    track.addEventListener('touchmove', function (e) {
      if (!dragging) return;
      dx = e.touches[0].clientX - sx;
      if (Math.abs(dx) > 6) moved = true;
      track.style.transform = 'translateX(calc(-' + (idx * 100) + '% + ' + dx + 'px))';
    }, { passive: true });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      track.style.transition = '';
      var w = box.clientWidth || 358;
      if (dx < -w * 0.18) go(idx + 1);
      else if (dx > w * 0.18) go(idx - 1);
      else go(idx);
      dx = 0;
      play();
    }
    track.addEventListener('touchend', endDrag);
    track.addEventListener('touchcancel', endDrag);
    /* 滑动过就不触发卡片点击，避免翻页时误入详情页 */
    track.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); moved = false; }
    }, true);
    go(0);
    play();
  }

  function patchHome() {
    if (location.pathname.indexOf('home.html') < 0) return;

    // (0) 头图占位 + 白纸包裹：白纸随内容滚动，滑上去盖住固定的照片
    //     只在第一次执行；已包裹则跳过（防止 setTimeout 多次调用重复包）
    var scroller = document.querySelector('.phone > .scroll');
    if (scroller && !scroller.querySelector('.mini-home-sheet')) {
      var sheet = document.createElement('div');
      sheet.className = 'mini-home-sheet';
      while (scroller.firstChild) sheet.appendChild(scroller.firstChild);
      var hero = document.createElement('div');
      hero.className = 'mini-home-hero';
      hero.setAttribute('aria-hidden', 'true');
      scroller.appendChild(hero);
      scroller.appendChild(sheet);

      // 白纸顶边两角的圆角随滚动收平：滑到顶时无缝接上，不留半截弧线
      scroller.addEventListener('scroll', function () {
        var hh = hero.offsetHeight || 92;
        var p = Math.min(1, scroller.scrollTop / Math.max(1, hh - 10));
        var r = (28 * (1 - p)).toFixed(1);
        sheet.style.borderRadius = r + 'px ' + r + 'px 0 0';
      }, { passive: true });
    }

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

    // (4) 搜索框内左侧：城市名 + 定位图标 + 竖线，点它仍可切换城市
    var searchBox = document.querySelector('.mini-search-row .brand-search');
    if (searchBox && !searchBox.querySelector('.mini-city')) {
      var cityName = '成都';
      try { cityName = localStorage.getItem('engchain-city') || '成都'; } catch (e) {}
      var cityChip = document.createElement('span');
      cityChip.className = 'mini-city';
      cityChip.setAttribute('role', 'button');
      cityChip.innerHTML = '<span class="mc-city-name">' + cityName + '</span>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-5.2-7-11a7 7 0 1 1 14 0c0 5.8-7 11-7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>';
      var citySep = document.createElement('span');
      citySep.className = 'mini-city-sep';
      searchBox.insertBefore(citySep, searchBox.firstChild);
      searchBox.insertBefore(cityChip, searchBox.firstChild);
      cityChip.addEventListener('click', function (e) {
        e.stopPropagation();
        e.preventDefault();
        if (!(window.UI && UI.cityPicker)) return;
        UI.cityPicker({
          current: cityName,
          onSelect: function (c) {
            cityName = String(c).replace(/市$/, '');
            cityChip.querySelector('.mc-city-name').textContent = cityName;
            try { localStorage.setItem('engchain-city', cityName); } catch (err) {}
            if (UI.toast) UI.toast('已切换至 ' + cityName, 'ok');
          }
        });
      });
    }

    // (5) 金刚区：清理历史折叠状态，并运行时删除两个已下线的入口。
    //     不能只改 home.html 源码——iframe 缓存旧版时源码改动不生效，
    //     从其他页切回首页会重新出现。故在注入层按文案强隐藏（两行固定 4 列由 CSS !important 保证）。
    var staleMore = document.querySelector('.mini-kk-more-wrap');
    if (staleMore && staleMore.parentNode) staleMore.parentNode.removeChild(staleMore);
    var hiddenItems = document.querySelectorAll('.home-kk .kk-item.mini-hidden');
    for (var hi = 0; hi < hiddenItems.length; hi++) hiddenItems[hi].classList.remove('mini-hidden');
    var fourRows = document.querySelectorAll('.home-kk .kk-row.mini-kk-four');
    for (var fi = 0; fi < fourRows.length; fi++) fourRows[fi].classList.remove('mini-kk-four');

    var removeLabels = ['投资融资', '联系客服'];
    var kkItems = document.querySelectorAll('.home-kk .kk-item');
    for (var ki = 0; ki < kkItems.length; ki++) {
      var labelEl = kkItems[ki].querySelector('.kk-label');
      var labelTxt = labelEl ? (labelEl.textContent || '').trim() : '';
      if (removeLabels.indexOf(labelTxt) >= 0) kkItems[ki].classList.add('mini-kk-removed');
    }

    // (6) 主视觉轮播替换成 4 张真实项目图
    patchHeroCarousel();

    document.documentElement.__miniHomePatched = true;
  }

  /* ---------- 10. 分享语义适配 ---------- */
  function patchShare() {
    var els = document.querySelectorAll('[data-action="share"], .share-btn, [onclick*="share"]');
    for (var i = 0; i < els.length; i++) {
      els[i].setAttribute('title', '点击右上角 ··· 转发给好友');
    }
  }

  /* ---------- 10.5 我的页：常设「App 专享功能」入口 ----------
     合规要求：下载入口不放在业务流程中，只在「我的」页常驻，用户主动查看。
     点击后进入功能说明页，陈述 App 端有哪些专享能力，不诱导、不奖励、不阻断。 */
  function injectAppFeatureEntry() {
    /* 宫格入口已撤：引导落点统一为「查看全部」页置顶的 mini-af-banner（8.6）。
       保留函数签名供 preview.html / miniAdapter 兼容调用，不再往 grid 追加第 5 格。 */
    return;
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

  /* ---------- 顶栏标题：按可用空间居中，避免被右侧图标压住 ----------
     原型 .nav-title / .topbar-title 写死 left:50%（整屏中心）。右侧有 2 枚图标时，
     nav-right 左缘退到 226px，4 字标题右缘到 229px（压 3px）；发现页顶栏同样压 2px。
     这里按「右图标左缘 - 8px」反推标题中心，优先贴屏幕中心，空间不够再左移；
     并限制最大宽度，绝不压左右导航。二级页与发现/消息页统一处理。 */
  function alignNavTitles() {
    var specs = [
      { nav: '.navbar', title: '.nav-title', right: '.nav-right', left: '.nav-back, .nav-divider, .nav-home' },
      { nav: '.topbar', title: '.topbar-title', right: '.topbar-right', left: '.topbar-left' }
    ];
    for (var s = 0; s < specs.length; s++) {
      var spec = specs[s];
      var navs = document.querySelectorAll(spec.nav);
      for (var i = 0; i < navs.length; i++) {
        var nav = navs[i];
        var title = nav.querySelector(spec.title);
        var right = nav.querySelector(spec.right);
        if (!title || !right) continue;
        var nr = nav.getBoundingClientRect();
        var rr = right.getBoundingClientRect();
        if (!nr.width) continue;
        var leftEnd = nr.left;
        var leftNodes = nav.querySelectorAll(spec.left);
        for (var j = 0; j < leftNodes.length; j++) {
          var lr = leftNodes[j].getBoundingClientRect();
          if (lr.right > leftEnd) leftEnd = lr.right;
        }
        var rightStart = rr.left;
        var avail = rightStart - leftEnd - 16;
        if (avail <= 0) continue;
        title.style.maxWidth = avail + 'px';
        title.style.overflow = 'hidden';
        title.style.textOverflow = 'ellipsis';
        title.style.whiteSpace = 'nowrap';
        var tw = title.offsetWidth;
        var center = nr.width / 2;
        var maxCenter = (rightStart - nr.left) - 8 - tw / 2;
        var minCenter = (leftEnd - nr.left) + 8 + tw / 2;
        if (center > maxCenter) center = maxCenter;
        if (center < minCenter) center = minCenter;
        /* 发现/消息页标题原型带 left:50%!important，必须同级写入才能覆盖 */
        title.style.setProperty('left', center + 'px', 'important');
      }
    }
  }

  /* ---------- 初始化 ---------- */
  function init() {
    autoLoginGate();
    injectCapsule();
    patchLogin();
    patchLoginUI();
    patchRegisterEntries();
    patchGLinks();
    patchLeakEntries();
    patchPublishGate();
    tagGEntries();
    removeUnfitEntries();
    patchShare();
    patchHome();
    patchWalletPrivacy();
    refineWalletRow();
    patchMeTopbar();
    injectAppFeatureEntry();
    injectPublishTab();
    syncIdentityView();
    alignNavTitles();
    initQuickGrid();
    initAllFunctions();
    patchQuickPages();
    splitMeWallet();
    hideRecentCard();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  // 延迟再跑，等待 common.js 注入 tabbar / 登录入口 / 金刚区渲染
  setTimeout(function () { init(); }, 600);
  setTimeout(function () { tagGEntries(); removeUnfitEntries(); patchLogin(); patchLoginUI(); patchPublishGate(); patchHome(); injectAppFeatureEntry(); syncIdentityView(); alignNavTitles(); initQuickGrid(); initAllFunctions(); patchQuickPages(); splitMeWallet(); hideRecentCard(); patchWalletPrivacy(); refineWalletRow(); }, 1500);
  /* 原型 KPI 数字有 600ms 动画，动画帧会覆盖置零，动画结束后再补两次 */
  setTimeout(syncIdentityView, 900);
  setTimeout(syncIdentityView, 1700);
})();
