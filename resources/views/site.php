<?php
/**
 * 站点管理：配置分门别类，左侧子菜单切换（基础设置 / 视频配置 / 接口设置 / OSS 存储）
 * 依赖 dashboard.js（子菜单切换、表单提交、Logo 上传）
 */
?>
<div class="full-panel">
  <div class="panel-header">
    <h2>站点管理</h2>
  </div>
  <div class="site-layout">
    <!-- 左侧子菜单 -->
    <nav class="site-menu">
      <a class="site-menu-item active" data-sec="secBasic">基础设置</a>
      <a class="site-menu-item" data-sec="secVideo">视频配置</a>
      <a class="site-menu-item" data-sec="secApi">接口设置</a>
      <a class="site-menu-item" data-sec="secOss">OSS 存储</a>
    </nav>

    <!-- 右侧配置区 -->
    <div class="site-panels">

      <!-- ===== 基础设置 ===== -->
      <div class="site-sec active" id="secBasic">
        <div class="site-form">
          <div class="form-item">
            <label>网站名称</label>
            <input type="text" id="scSiteName" placeholder="浏览器标题、登录页标题">
          </div>
          <div class="form-item">
            <label>顶部扫光文字</label>
            <input type="text" id="scScreenName" placeholder="大屏顶部横幅扫光文字，如：某小区智慧施工数字孪生平台监管大屏">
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
            <label></label>
            <button class="btn btn-orange sc-save-btn">保 存</button>
          </div>
        </div>
      </div>

      <!-- ===== 视频配置 ===== -->
      <div class="site-sec" id="secVideo">
        <div class="site-form">
          <div class="form-item">
            <label>画面检测视频流</label>
            <input type="text" id="scDetectStreamUrl" placeholder="如：http://127.0.0.1:8080/stream">
            <p class="form-tip">画面检测模块的视频流地址，支持 MJPEG / HLS(m3u8) / FLV / MP4</p>
          </div>
          <div class="form-item">
            <label>施工画面视频流</label>
            <textarea id="scCameraStreams" rows="4" placeholder="每行一路，格式：名称,地址（名称可省略）&#10;如：1号楼东侧,rtsp://192.168.1.10:554/stream&#10;支持 rtsp / rtmp / m3u8 / flv / mp4 / MJPEG，最多 9 路"></textarea>
            <p class="form-tip">施工画面模块的多路视频地址，每行一路，最多 9 路（2×2 显示前 4 路，3×3 显示最多 9 路）</p>
          </div>
          <div class="form-item">
            <label>视频流转流网关</label>
            <input type="text" id="scStreamGateway" placeholder="如：http://192.168.1.10:8080/live">
            <p class="form-tip">浏览器无法直接播放 rtsp/rtmp 流，配置后自动按「网关/地址」前缀转换为 http-flv/hls 播放，如 rtsp://x/y → http://192.168.1.10:8080/live/x/y</p>
          </div>
          <div class="form-item">
            <label></label>
            <button class="btn btn-orange sc-save-btn">保 存</button>
          </div>
        </div>
      </div>

      <!-- ===== 接口设置 ===== -->
      <div class="site-sec" id="secApi">
        <div class="site-form">
          <div class="form-item">
            <label>YOLO 画面检测接口</label>
            <input type="text" id="scDetectApiUrl" placeholder="http://127.0.0.1:5000">
            <p class="form-tip">YOLO 墙体空鼓检测服务地址，画面检测页从此地址拉取 MJPEG 视频流（/video）和实时检测结果（/api/detect）</p>
          </div>
          <div class="form-item">
            <label>空鼓音频提交接口</label>
            <input type="text" id="scAcousticApiUrl" placeholder="如：http://xxx.com/api/acoustic/upload">
            <p class="form-tip">空鼓声学检测音频切片的后台提交接口地址，接口后续对接，可先留空</p>
          </div>
          <div class="form-item">
            <label></label>
            <button class="btn btn-orange sc-save-btn">保 存</button>
          </div>
        </div>
      </div>

      <!-- ===== OSS 存储 ===== -->
      <div class="site-sec" id="secOss">
        <div class="site-form">
          <div class="form-item">
            <label>OSS AccessKey ID</label>
            <input type="text" id="scOssAccessKeyId" placeholder="如：LTAI5t****">
            <p class="form-tip">阿里云 AccessKey ID（数字孪生模型上传到 OSS 用，未配置 OSS 时模型保存到本地服务器）</p>
          </div>
          <div class="form-item">
            <label>OSS AccessKey Secret</label>
            <input type="password" id="scOssAccessKeySecret" placeholder="AccessKey Secret">
            <p class="form-tip">阿里云 AccessKey Secret，与 AccessKey ID 配套使用</p>
          </div>
          <div class="form-item">
            <label>OSS 存储桶</label>
            <input type="text" id="scOssBucket" placeholder="如：my-bucket">
            <p class="form-tip">存储桶名称（Bucket），模型上传到存储桶的 twin/ 目录下，对象设为公共读</p>
          </div>
          <div class="form-item">
            <label>OSS Endpoint</label>
            <input type="text" id="scOssEndpoint" placeholder="如：oss-cn-hangzhou.aliyuncs.com">
            <p class="form-tip">存储桶所在区域的 Endpoint 地址，可不带 https:// 前缀</p>
          </div>
          <div class="form-item">
            <label>OSS 自定义存储桶域名</label>
            <input type="text" id="scOssCdnDomain" placeholder="如：oss.example.com（可选）">
            <p class="form-tip">存储桶绑定的自定义域名（CNAME），配置后模型访问 URL 用该域名生成（https://oss.example.com/twin/xxx.glb）；留空则使用 bucket.endpoint 默认域名</p>
          </div>
          <div class="form-item">
            <label></label>
            <button class="btn btn-orange sc-save-btn">保 存</button>
          </div>
        </div>
      </div>

    </div>
  </div>
</div>
