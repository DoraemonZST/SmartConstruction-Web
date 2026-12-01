<?php
/**
 * 画面检测模块页（独立模块，不显示侧边栏）
 * 左侧：实时视频画面（默认 http://127.0.0.1:8080/stream，站点管理可自定义）
 *       左下角设置按钮：点击旋转画面 90°
 * 右侧：空鼓检测提示弹窗（检测到空鼓特征 / 空鼓大小 / 空鼓位置）
 */
$detectStreamUrl = SiteConfig::get('detect_stream_url', 'http://127.0.0.1:8080/stream');
?>
<div class="detect-wrap">
  <!-- 左侧：视频画面区 -->
  <div class="detect-stage" data-stream-url="<?= htmlspecialchars($detectStreamUrl, ENT_QUOTES) ?>">
    <div class="detect-player" id="detectPlayer">
      <!-- JS 按流格式渲染 <img>（MJPEG）或 <video>（m3u8/flv/mp4） -->
    </div>

    <!-- 左下角：旋转设置按钮 -->
    <div class="detect-controls">
      <button class="detect-btn" id="detectRotateBtn" title="旋转画面 90°">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>
        </svg>
        <span>旋转 90°</span>
      </button>
      <button class="detect-btn" id="detectRotate180Btn" title="旋转画面 180°">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 21a9 9 0 1 1 2.64-6.36"/><path d="M21 12v6h-6"/>
        </svg>
        <span>旋转 180°</span>
      </button>
      <button class="detect-btn" id="detectFlipBtn" title="水平镜像反转">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 3v18"/><path d="M8 7l4-4 4 4"/><path d="M8 17l4 4 4-4"/>
        </svg>
        <span>镜像反转</span>
      </button>
      <button class="detect-btn" id="detectResetBtn" title="恢复原始方向">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 12a9 9 0 1 0 2.64-6.36"/><path d="M3 3v6h6"/>
        </svg>
        <span>复位</span>
      </button>
      <span class="detect-ctrl-sep"></span>
      <button class="detect-btn active" id="detectRatio169Btn" title="视频画面 16:9 布局">
        <span>16:9</span>
      </button>
      <button class="detect-btn" id="detectRatio43Btn" title="视频画面 4:3 布局">
        <span>4:3</span>
      </button>
      <span class="detect-ctrl-sep"></span>
      <button class="detect-btn" id="detectReportBtn" title="问题上报">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
        </svg>
        <span>问题上报</span>
      </button>
    </div>
  </div>

  <!-- 右侧：检测提示弹窗 -->
  <aside class="detect-sidebar">
    <div class="detect-side-head">
      <i class="title-bar"></i>空鼓检测提示
      <button class="detect-side-clear" id="detectClearBtn" title="清空提示">清空</button>
    </div>
    <div class="detect-alert-list" id="detectAlertList">
      <!-- JS 实时插入检测提示弹窗 -->
      <div class="detect-alert-empty" id="detectAlertEmpty">暂无检测提示，正在监听视频流…</div>
    </div>
  </aside>

  <!-- 问题上报弹窗 -->
  <div class="detect-report-mask" id="detectReportMask">
    <div class="detect-report-modal">
      <div class="detect-report-head">
        <i class="title-bar"></i>问题上报
        <button class="detect-report-close" id="detectReportClose" title="关闭">×</button>
      </div>
      <div class="detect-report-body">
        <div class="detect-report-row">
          <label>问题类型</label>
          <select id="drType">
            <option value="空鼓">空鼓</option>
            <option value="裂缝">裂缝</option>
            <option value="渗漏">渗漏</option>
            <option value="其他">其他</option>
          </select>
        </div>
        <div class="detect-report-row">
          <label>问题位置</label>
          <input type="text" id="drPos" placeholder="如：3 号楼 12F 东侧墙面">
        </div>
        <div class="detect-report-row">
          <label>问题描述</label>
          <textarea id="drDesc" rows="3" placeholder="补充问题描述…"></textarea>
        </div>
      </div>
      <div class="detect-report-foot">
        <button class="detect-btn" id="drSubmitBtn">提交上报</button>
        <button class="detect-btn" id="drCancelBtn">取消</button>
      </div>
    </div>
  </div>
</div>
