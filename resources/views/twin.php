<?php
/**
 * 数字孪生平台模块页（独立模块，不显示侧边栏）
 * 右上角：「数字孪生平台设置」按钮 → 弹出菜单上传数字孪生平台模型（.glb/.gltf）
 * 主界面：three.js 实时预览小区整体楼栋模型（拖拽旋转 / 滚轮缩放）
 */
$twinModel = SiteConfig::get('twin_model', '');
?>
<div class="twin-wrap">
  <!-- 右上角：数字孪生平台设置按钮 -->
  <div class="twin-toolbar">
    <button class="detect-btn twin-settings-btn" id="twinSettingsBtn" title="数字孪生平台设置">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="3"/>
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
      </svg>
      <span>数字孪生平台设置</span>
    </button>
  </div>

  <!-- 设置弹出菜单：上传数字孪生平台模型 -->
  <div class="twin-settings" id="twinSettings">
    <div class="twin-settings-head">数字孪生平台设置</div>
    <div class="twin-settings-body">
      <div class="twin-settings-row">
        <label>当前模型</label>
        <div class="twin-model-name" id="twinModelName" title="<?= htmlspecialchars($twinModel, ENT_QUOTES) ?>"><?= $twinModel !== '' ? htmlspecialchars(basename($twinModel)) : '暂未上传模型' ?></div>
      </div>
      <div class="twin-settings-row">
        <label>上传模型</label>
        <input type="file" id="twinModelFile" accept=".glb,.gltf">
      </div>
      <p class="twin-settings-tip">支持 glb / gltf 格式（推荐 glb 单文件），不超过 200MB；上传后主界面立即实时预览</p>
    </div>
  </div>

  <!-- 主界面：小区整体楼栋模型实时预览 -->
  <div class="twin-stage" id="twinStage" data-model-url="<?= htmlspecialchars($twinModel, ENT_QUOTES) ?>">
    <div class="twin-empty" id="twinEmpty">暂未上传数字孪生平台模型<br>请点击右上角「数字孪生平台设置」上传小区整体楼栋模型（.glb / .gltf）</div>
  </div>
</div>

<script src="/assets/js/three.min.js"></script>
<script src="/assets/js/GLTFLoader.js"></script>
<script src="/assets/js/OrbitControls.js"></script>
