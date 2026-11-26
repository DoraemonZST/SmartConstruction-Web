<?php
/**
 * 总览页模板：驾驶舱指标 + 工序状态分布 + 报验趋势 + 告警列表
 */
?>
<div class="dash-wrap">
  <aside class="side-col">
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

    <section class="card card-status">
      <div class="card-title"><i class="title-bar"></i>工序状态分布</div>
      <div class="card-body chart-flex">
        <div id="statusChart" class="chart"></div>
        <div id="statusLegend" class="status-legend"></div>
      </div>
    </section>

    <section class="card card-trend">
      <div class="card-title"><i class="title-bar"></i>近7日报验趋势</div>
      <div class="card-body">
        <div id="trendChart" class="chart"></div>
      </div>
    </section>
  </aside>

  <section class="main-col">
    <section class="card" style="height:100%">
      <div class="card-title"><i class="title-bar"></i>实时告警</div>
      <div class="card-body">
        <table class="data-table" id="overviewAlarmTable">
          <thead>
            <tr><th>告警类型</th><th>级别</th><th>告警内容</th><th>状态</th><th>告警时间</th></tr>
          </thead>
          <tbody id="overviewAlarmBody"></tbody>
        </table>
      </div>
    </section>
  </section>
</div>
