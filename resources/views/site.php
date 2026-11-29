<?php
/**
 * 站点管理：网站名称 / 大屏显示名称 / 备案号 / 站点Logo / 底部文字 / 技术支持方
 * 依赖 dashboard.js（表单提交、Logo 上传）
 */
?>
<div class="full-panel">
  <div class="panel-header">
    <h2>站点管理</h2>
  </div>
  <div style="padding:24px 28px">
    <div class="site-form">
      <div class="form-item">
        <label>网站名称</label>
        <input type="text" id="scSiteName" placeholder="浏览器标题、登录页标题">
      </div>
      <div class="form-item">
        <label>大屏显示名称</label>
        <input type="text" id="scScreenName" placeholder="大屏顶部导航栏显示名称">
      </div>
      <div class="form-item">
        <label>备案号</label>
        <input type="text" id="scIcp" placeholder="如：京ICP备00000000号">
      </div>
      <div class="form-item">
        <label>站点Logo</label>
        <div class="logo-upload">
          <img id="scLogoPreview" src="" alt="Logo预览" style="display:none">
          <span id="scLogoEmpty" class="logo-empty">暂无 Logo</span>
          <input type="file" id="scLogoFile" accept=".png,.jpg,.jpeg,.gif,.svg,.webp">
          <input type="hidden" id="scLogo">
          <p class="form-tip">支持 png/jpg/jpeg/gif/svg/webp，不超过 2MB</p>
        </div>
      </div>
      <div class="form-item">
        <label>底部文字</label>
        <input type="text" id="scFooterText" placeholder="页面底部展示的文字">
      </div>
      <div class="form-item">
        <label>技术支持方</label>
        <input type="text" id="scTechSupport" placeholder="如：某某科技有限公司">
      </div>
      <div class="form-item">
        <label>画面检测视频流</label>
        <input type="text" id="scDetectStreamUrl" placeholder="如：http://127.0.0.1:8080/stream">
        <p class="form-tip">画面检测模块的视频流地址，支持 MJPEG / HLS(m3u8) / FLV / MP4</p>
      </div>
      <div class="form-item">
        <label></label>
        <button class="btn btn-orange" id="scSaveBtn">保 存</button>
      </div>
    </div>
  </div>
</div>
