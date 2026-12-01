<?php
/**
 * 施工画面模块页（独立模块，不显示侧边栏）
 * 多路视频画面：默认 2×2（4 画面），可切换 3×3（最多 9 画面）
 * 视频流地址 / 转流网关在「站点管理」配置：
 *   camera_streams：多行文本，每行「名称,地址」（名称可省略），最多 9 路
 *   stream_gateway：rtsp / rtmp 流经此前缀转换为 http-flv / hls 播放
 * 支持格式：m3u8(hls.js) / flv(flv.js) / mp4(原生 video) / MJPEG(img) / rtsp、rtmp(经网关转换)
 */
$cameraStreams = SiteConfig::get('camera_streams', '');
$streamGateway = SiteConfig::get('stream_gateway', '');
?>
<div class="construction-wrap"
     data-streams="<?= htmlspecialchars($cameraStreams, ENT_QUOTES) ?>"
     data-gateway="<?= htmlspecialchars($streamGateway, ENT_QUOTES) ?>">
  <!-- 顶部工具栏：标题 + 画面布局切换 -->
  <div class="construction-toolbar">
    <div class="construction-title"><i class="title-bar"></i>施工画面</div>
    <div class="construction-tools">
      <button class="detect-btn active" id="camGrid2Btn" title="2×2 四画面布局">2×2</button>
      <button class="detect-btn" id="camGrid3Btn" title="3×3 九画面布局">3×3</button>
      <span class="detect-ctrl-sep"></span>
      <button class="detect-btn" id="camRefreshBtn" title="重新加载视频流">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>
        </svg>
        <span>刷新</span>
      </button>
    </div>
  </div>

  <!-- 视频画面网格（JS 按站点管理配置的视频流渲染） -->
  <div class="cam-grid grid-2" id="camGrid"></div>
</div>
