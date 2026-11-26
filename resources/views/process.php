<?php
/**
 * 工序台账页模板：全屏表格（复用底部台账的交互模块）
 */
?>
<div class="full-panel">
  <div class="table-toolbar">
    <div class="table-tabs">
      <button class="tt active" data-tab="process">工序台账</button>
      <button class="tt" data-tab="worker">施工员</button>
      <button class="tt" data-tab="report">实时报验</button>
      <button class="tt" data-tab="alarm">实时告警</button>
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
      <button class="btn btn-orange" id="addReportBtn">＋ 新增报验</button>
      <button class="btn btn-blue" id="exportBtn">导出</button>
    </div>
  </div>
  <div class="table-box">
    <table class="data-table" id="dataTable">
      <thead id="dataThead"></thead>
      <tbody id="dataTbody"></tbody>
    </table>
  </div>
  <div class="pagination" id="pagination"></div>
</div>

<!-- 弹窗：新增报验 -->
<div class="modal-mask" id="reportModal">
  <div class="modal">
    <div class="modal-head">
      <span>新增报验</span>
      <button class="modal-close" data-close="reportModal">×</button>
    </div>
    <div class="modal-body">
      <div class="form-item">
        <label>工序名称</label>
        <select id="reportProcess"></select>
      </div>
      <div class="form-item">
        <label>报验照片数</label>
        <input type="number" id="reportPhotos" value="10" min="0">
      </div>
      <div class="form-item">
        <label>通过数量</label>
        <input type="number" id="reportPass" value="8" min="0">
      </div>
    </div>
    <div class="modal-foot">
      <button class="btn btn-blue" data-close="reportModal">取消</button>
      <button class="btn btn-orange" id="reportSubmit">提交</button>
    </div>
  </div>
</div>
