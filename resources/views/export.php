<?php
/**
 * 资料导出页模板
 */
?>
<div class="full-panel">
  <div class="table-toolbar">
    <div class="table-tabs">
      <button class="tt active">资料导出</button>
    </div>
    <div class="table-actions">
      <input type="text" id="filterKeyword" class="filter-input" placeholder="工序名称筛选">
      <select id="filterStatus" class="filter-select">
        <option value="">全部状态</option>
        <option value="0">待开工</option>
        <option value="1">施工中</option>
        <option value="2">已完成</option>
        <option value="3">已延期</option>
      </select>
      <button class="btn btn-orange" id="exportBtn">导出工序台账 CSV</button>
    </div>
  </div>
  <div class="export-cards">
    <div class="export-card">
      <div class="export-icon">📊</div>
      <h3>工序台账</h3>
      <p>导出全部工序的名称、施工员、安全员、开工/完工时间与状态（CSV，Excel 可直接打开）。</p>
      <button class="btn btn-blue export-link" data-url="/api/process/export">立即导出</button>
    </div>
    <div class="export-card">
      <div class="export-icon">📈</div>
      <h3>报验趋势</h3>
      <p>近 7 日报验与通过数量数据，可用于线下统计分析。</p>
      <button class="btn btn-blue export-link" data-url="/api/process/export?type=report">立即导出</button>
    </div>
    <div class="export-card">
      <div class="export-icon">📋</div>
      <h3>告警记录</h3>
      <p>汇总待处理与已处理告警，供安全台账归档。</p>
      <button class="btn btn-blue export-link" data-url="/api/process/export?type=alarm">立即导出</button>
    </div>
  </div>
</div>
