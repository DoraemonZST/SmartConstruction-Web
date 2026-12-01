<?php
/**
 * 空鼓声学检测模块页（独立模块，不显示侧边栏）
 * 功能：上传 m4a/mp3 音频 → 按每 10 秒自动切片（末尾不足 10 秒单独成片）→ 逐片提交后台接口
 * 提交接口地址在「站点管理 → 空鼓音频提交接口」配置（接口后续对接）
 */
?>
<div class="full-panel">
  <div class="table-toolbar">
    <div class="table-tabs">
      <button class="tt active">空鼓声学检测</button>
    </div>
    <div class="table-actions">
      <button class="detect-btn" id="acousticSubmitBtn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/></svg>
        提交全部切片
      </button>
      <button class="detect-btn" id="acousticClearBtn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
        清空列表
      </button>
    </div>
  </div>
  <div class="acoustic-wrap">
    <!-- 上传区 -->
    <div class="acoustic-uploader" id="acousticDrop">
      <svg viewBox="0 0 24 24" width="42" height="42" fill="none" stroke="#7fb0ff" stroke-width="1.6">
        <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
      </svg>
      <h3>点击或拖拽上传空鼓检测音频</h3>
      <p>支持 m4a / mp3 格式，可多选；上传后自动按每 10 秒切分（末尾不足 10 秒单独成片），逐片提交到后台接口</p>
      <input type="file" id="acousticFile" accept=".m4a,.mp3,audio/mp4,audio/mpeg" multiple hidden>
    </div>
    <!-- 提交接口状态 -->
    <div class="acoustic-info" id="acousticInfo">提交接口：加载中…</div>
    <!-- 切片列表 -->
    <div class="acoustic-list">
      <table class="acoustic-table">
        <thead>
          <tr>
            <th style="width:60px">序号</th>
            <th>来源文件</th>
            <th style="width:140px">时间段</th>
            <th style="width:90px">时长</th>
            <th style="width:90px">大小</th>
            <th style="width:210px">试听</th>
            <th style="width:110px">状态</th>
          </tr>
        </thead>
        <tbody id="acousticTbody">
          <tr class="acoustic-empty-row"><td colspan="7">暂无切片，请先上传音频文件</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</div>
