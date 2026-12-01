<?php
/**
 * 问题导出模块页（独立模块，不显示侧边栏）
 * 实时汇总空鼓声学检测 / 画面检测两页产生的问题记录（localStorage IssueStore），
 * 生成总结并支持导出 PDF（html2canvas + jsPDF）
 */
?>
<div class="full-panel">
  <div class="table-toolbar">
    <div class="table-tabs">
      <button class="tt active">问题导出</button>
    </div>
    <div class="table-actions">
      <select id="issueFilter" class="issue-filter">
        <option value="">全部来源</option>
        <option value="空鼓声学检测">空鼓声学检测</option>
        <option value="画面检测">画面检测</option>
      </select>
      <button class="detect-btn" id="issueSummaryBtn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>
        生成总结
      </button>
      <button class="detect-btn" id="issuePdfBtn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
        导出 PDF
      </button>
      <button class="detect-btn" id="issueClearBtn">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
        清空记录
      </button>
    </div>
  </div>
  <div class="issue-wrap">
    <!-- 统计卡片 -->
    <div class="issue-stats">
      <div class="issue-stat"><div class="issue-stat-val" id="issueStatTotal">0</div><div class="issue-stat-key">问题总数</div></div>
      <div class="issue-stat"><div class="issue-stat-val" id="issueStatAcoustic">0</div><div class="issue-stat-key">空鼓声学检测</div></div>
      <div class="issue-stat"><div class="issue-stat-val" id="issueStatDetect">0</div><div class="issue-stat-key">画面检测</div></div>
      <div class="issue-stat"><div class="issue-stat-val" id="issueStatTypes">0</div><div class="issue-stat-key">问题类型数</div></div>
    </div>
    <!-- 报告区（导出 PDF 目标） -->
    <div class="issue-report" id="issueReport">
      <h2 class="issue-report-title">问题检测汇总报告</h2>
      <div class="issue-report-meta" id="issueReportMeta">生成时间：-</div>
      <div class="issue-summary" id="issueSummary">暂无问题记录。</div>
      <table class="issue-table">
        <thead>
          <tr>
            <th style="width:50px">序号</th>
            <th style="width:110px">来源</th>
            <th style="width:80px">类型</th>
            <th style="width:170px">位置</th>
            <th>描述</th>
            <th style="width:150px">上报时间</th>
            <th style="width:60px">操作</th>
          </tr>
        </thead>
        <tbody id="issueTbody">
          <tr class="issue-empty-row"><td colspan="7">暂无问题记录</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</div>
<script src="/assets/js/html2canvas.min.js"></script>
<script src="/assets/js/jspdf.umd.min.js"></script>
