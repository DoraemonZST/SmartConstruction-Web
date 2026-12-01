<?php
/**
 * 主大屏页面（数据驾驶舱）
 * 布局：顶部导航（layout）→ 左侧数据栏 25% + 右侧施工画面入口 75% → 底部工序台账表格（固定高度）
 */
?>
<div class="dash-wrap">
  <!-- ===== 左侧数据栏（三块卡片） ===== -->
  <aside class="side-col">

    <!-- 1. 项目驾驶舱 -->
    <section class="card card-cockpit">
      <div class="card-title"><i class="title-bar"></i>项目驾驶舱</div>
      <div class="card-body">
        <div class="kpi-row">
          <div class="kpi">
            <div class="kpi-num"><span id="kpiProjects" class="count-up">0</span></div>
            <div class="kpi-label">项目总数</div>
          </div>
          <div class="kpi">
            <div class="kpi-num big orange"><span id="kpiRate" class="count-up">0</span>%</div>
            <div class="kpi-label">工序完成率</div>
          </div>
          <div class="kpi">
            <div class="kpi-num"><span id="kpiPhotos" class="count-up">0</span><em>张</em></div>
            <div class="kpi-label">报验照片</div>
          </div>
        </div>
        <div class="kpi-row">
          <div class="kpi icon-kpi">
            <span class="kpi-ico ico-smile">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2f7ff5" stroke-width="2">
                <circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>
              </svg>
            </span>
            <div>
              <div class="kpi-num"><span id="kpiWorkers" class="count-up">0</span></div>
              <div class="kpi-label">在线人员</div>
            </div>
          </div>
          <div class="kpi icon-kpi">
            <span class="kpi-ico ico-alarm">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#f7941d" stroke-width="2">
                <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
              <span class="red-dot" id="alarmDot">0</span>
            </span>
            <div>
              <div class="kpi-num"><span id="kpiAlarms" class="count-up">0</span></div>
              <div class="kpi-label">告警待处理</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 2. 工序状态分布 -->
    <section class="card card-status">
      <div class="card-title"><i class="title-bar"></i>工序状态分布</div>
      <div class="card-body chart-flex">
        <div id="statusChart" class="chart"></div>
        <div id="statusLegend" class="status-legend"></div>
      </div>
    </section>

    <!-- 3. 近7日报验趋势 -->
    <section class="card card-trend">
      <div class="card-title"><i class="title-bar"></i>近7日报验趋势</div>
      <div class="card-body">
        <div id="trendChart" class="chart"></div>
      </div>
    </section>
  </aside>

  <!-- ===== 右侧主区：施工画面入口卡片（多路视频在「施工画面」模块页查看） ===== -->
  <section class="main-col">
    <div class="entry-card">
      <i class="entry-corner tl"></i><i class="entry-corner tr"></i>
      <i class="entry-corner bl"></i><i class="entry-corner br"></i>
      <div class="entry-scan"></div>
      <div class="entry-inner">
        <div class="entry-icon">
          <svg viewBox="0 0 24 24" width="62" height="62" fill="none" stroke="#f7941d" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/>
          </svg>
        </div>
        <div class="entry-title">施工画面</div>
        <div class="entry-desc">多路施工实时视频监控 · 2×2 / 3×3 画面切换<br>支持 rtsp / rtmp / m3u8 / flv / mp4 视频流</div>
        <a class="entry-btn" href="/construction">
          <span>进入施工画面</span>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </a>
      </div>
    </div>
  </section>
</div>

<!-- ===== 底部：工序台账表格 ===== -->
<section class="table-panel">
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
</section>

<!-- ===== 弹窗：新增报验 ===== -->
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
