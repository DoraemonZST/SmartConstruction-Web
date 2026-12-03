<?php
/**
 * 住宅小区外墙施工数字孪生监控平台
 *
 * 页面布局：顶部标题栏 + 左侧项目面板 + 右侧监控面板 + 中间 3D 主视口 + 底部状态栏
 * 模型：浏览器本地 .glb 文件直接解析预览，不上传服务器 / OSS
 * 三维场景：天空环境贴图、无光影平渲、自动旋转 / 拖拽 / 缩放
 */
?>
<div class="twin-page">

  <!-- ========== 顶部标题栏 ========== -->
  <div class="twin-topbar">
    <div class="twin-topbar-left">
      <svg class="twin-topbar-icon" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 21h18"/>
        <path d="M5 21V7l7-4 7 4v14"/>
        <path d="M9 21v-6h6v6"/>
        <path d="M9 10h.01M15 10h.01"/>
      </svg>
      <h1 class="twin-topbar-title">某小区外墙施工数字孪生监控平台</h1>
    </div>
    <div class="twin-topbar-right">
      <span class="twin-topbar-time" id="twinClock">--</span>
      <button class="twin-topbar-btn" id="twinSettingsBtn" title="模型设置">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
        设置
      </button>
    </div>
  </div>

  <!-- ========== 主体区域 ========== -->
  <div class="twin-main">

    <!-- 左侧面板：项目信息 + 模型控制 -->
    <div class="twin-panel twin-panel-left" id="twinPanelLeft">
      <div class="twin-panel-section">
        <div class="twin-panel-sec-head">
          <svg class="twin-panel-sec-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/>
          </svg> 项目概况
        </div>
        <div class="twin-info-row">
          <span class="twin-info-label">项目名称</span>
          <span class="twin-info-val">某小区住宅工程</span>
        </div>
        <div class="twin-info-row">
          <span class="twin-info-label">总楼栋数</span>
          <span class="twin-info-val" id="twinBuildingCount">12 栋</span>
        </div>
        <div class="twin-info-row">
          <span class="twin-info-label">施工阶段</span>
          <span class="twin-info-val"><span class="twin-badge twin-badge-progress">外墙施工中</span></span>
        </div>
        <div class="twin-info-row">
          <span class="twin-info-label">监控天数</span>
          <span class="twin-info-val" id="twinMonitorDays">-- 天</span>
        </div>
      </div>

      <div class="twin-panel-section">
        <div class="twin-panel-sec-head">
          <svg class="twin-panel-sec-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
          </svg> 模型控制
        </div>
        <div class="twin-panel-body">
          <div class="twin-model-status" id="twinModelStatus">
            <span class="twin-model-dot offline"></span>
            <span id="twinModelNameSmall">未加载模型</span>
          </div>
          <label class="twin-upload-btn" for="twinModelFile">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
            加载本地模型
          </label>
          <input type="file" id="twinModelFile" accept=".glb,.gltf" hidden>
          <p class="twin-upload-hint">支持 .glb / .gltf，浏览器本地解析预览<br>不上传服务器，刷新后需重新加载</p>
        </div>
      </div>
    </div>

    <!-- 中间：3D 主视口 -->
    <div class="twin-viewport" id="twinStage">
      <div class="twin-viewport-empty" id="twinEmpty">
        <div class="twin-empty-icon">
          <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
            <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
          </svg>
        </div>
        <div class="twin-empty-title">未加载三维模型</div>
        <div class="twin-empty-hint">请在左侧「模型控制」面板加载本地 .glb 文件</div>
      </div>
    </div>

    <!-- 右侧面板：监控状态 + 施工进度 -->
    <div class="twin-panel twin-panel-right" id="twinPanelRight">
      <div class="twin-panel-section">
        <div class="twin-panel-sec-head">
          <svg class="twin-panel-sec-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
          </svg> 监控状态
        </div>
        <div class="twin-status-grid">
          <div class="twin-status-card">
            <div class="twin-status-num" id="twinCameraOnline">6</div>
            <div class="twin-status-label">监控路数</div>
          </div>
          <div class="twin-status-card">
            <div class="twin-status-num twin-c-green">12</div>
            <div class="twin-status-label">传感器在线</div>
          </div>
          <div class="twin-status-card">
            <div class="twin-status-num">24h</div>
            <div class="twin-status-label">持续监控</div>
          </div>
          <div class="twin-status-card">
            <div class="twin-status-num twin-c-orange" id="twinAlertCount">0</div>
            <div class="twin-status-label">待处理告警</div>
          </div>
        </div>
      </div>

      <div class="twin-panel-section">
        <div class="twin-panel-sec-head">
          <svg class="twin-panel-sec-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>
          </svg> 外墙施工进度
        </div>
        <div class="twin-progress-list">
          <div class="twin-progress-item">
            <div class="twin-progress-head">
              <span>基层处理</span>
              <span>100%</span>
            </div>
            <div class="twin-progress-bar"><div class="twin-progress-fill" style="width:100%"></div></div>
          </div>
          <div class="twin-progress-item">
            <div class="twin-progress-head">
              <span>保温层施工</span>
              <span>85%</span>
            </div>
            <div class="twin-progress-bar"><div class="twin-progress-fill twin-pf-orange" style="width:85%"></div></div>
          </div>
          <div class="twin-progress-item">
            <div class="twin-progress-head">
              <span>抗裂砂浆层</span>
              <span>60%</span>
            </div>
            <div class="twin-progress-bar"><div class="twin-progress-fill twin-pf-orange" style="width:60%"></div></div>
          </div>
          <div class="twin-progress-item">
            <div class="twin-progress-head">
              <span>饰面层施工</span>
              <span>20%</span>
            </div>
            <div class="twin-progress-bar"><div class="twin-progress-fill twin-pf-blue" style="width:20%"></div></div>
          </div>
        </div>
      </div>

      <div class="twin-panel-section">
        <div class="twin-panel-sec-head">
          <svg class="twin-panel-sec-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>
          </svg> 实时告警
        </div>
        <div class="twin-alert-list" id="twinAlertList">
          <div class="twin-alert-empty">暂无告警信息</div>
        </div>
      </div>
    </div>
  </div>

  <!-- ========== 底部状态栏 ========== -->
  <div class="twin-bottombar">
    <span class="twin-bottombar-item">
      <span class="twin-bottombar-dot"></span> 三维引擎就绪
    </span>
    <span class="twin-bottombar-item">拖拽旋转 | 滚轮缩放 | 右键平移</span>
    <span class="twin-bottombar-item" id="twinBottombarModel">模型未加载</span>
  </div>

</div>

<script src="/assets/js/three.min.js"></script>
<script src="/assets/js/GLTFLoader.js"></script>
<script src="/assets/js/OrbitControls.js"></script>