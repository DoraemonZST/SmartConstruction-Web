/**
 * PC端施工平台大屏管理系统 - 交互脚本
 * 模块：驾驶舱 KPI / 环形图 / 柱状图 / 视频九宫格 / 台账表格 / 弹窗 / 消息 / 自动刷新
 * 数据全部通过 REST API 异步加载，驾驶舱与趋势数据每 30 秒自动刷新
 */
(function () {
  'use strict';

  /* ===================== 工具 ===================== */
  /** 请求 JSON 接口；未登录（code 401）时跳转登录页 */
  function api(url, options) {
    return fetch(url, options).then(function (res) {
      return res.json();
    }).then(function (json) {
      if (json.code === 401) { location.href = '/login'; throw new Error('未登录'); }
      if (json.code !== 0) { toast(json.msg || '请求失败'); throw new Error(json.msg); }
      return json.data;
    });
  }

  /** 轻提示 */
  function toast(msg) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2200);
  }

  /** 数字滚动动画（countUp），无库时降级为直接赋值 */
  function animateCount(el, value) {
    if (!el) return;
    value = Number(value) || 0;
    if (window.countUp && window.countUp.CountUp) {
      var cu = new window.countUp.CountUp(el, value, { duration: 1.6, separator: '' });
      if (!cu.error) { cu.start(); return; }
    }
    el.textContent = value;
  }

  var $ = function (id) { return document.getElementById(id); };

  /* ===================== 顶部：全屏 / 铃铛 ===================== */
  var fullBtn = $('fullBtn');
  if (fullBtn) {
    fullBtn.addEventListener('click', function () {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        document.documentElement.requestFullscreen();
      }
    });
  }

  /** 刷新消息未读角标 */
  function refreshBadge() {
    api('/api/message/list').then(function (data) {
      var badge = $('msgBadge');
      if (!badge) return;
      if (data.unread > 0) {
        badge.textContent = data.unread;
        badge.style.display = '';
      } else {
        badge.style.display = 'none';
      }
    }).catch(function () {});
  }

  var bellBtn = $('bellBtn');
  if (bellBtn) {
    bellBtn.addEventListener('click', function () { location.href = '/message'; });
    refreshBadge();
  }

  /* ===================== 驾驶舱 KPI ===================== */
  function loadCockpit() {
    api('/api/stats/overview').then(function (data) {
      animateCount($('kpiProjects'), data.project_total);
      animateCount($('kpiRate'), data.process_done_rate);
      animateCount($('kpiPhotos'), data.report_photo_today);
      animateCount($('kpiWorkers'), data.online_workers);
      animateCount($('kpiAlarms'), data.alarm_pending);
      var dot = $('alarmDot');
      if (dot) dot.textContent = data.alarm_pending;
    }).catch(function () {});
  }

  /* ===================== 工序状态分布（环形图） ===================== */
  var STATUS_COLORS = { 2: '#2ecc71', 1: '#f7941d', 0: '#8aa0c2', 3: '#ff4d4f' };
  var statusChart = null;

  function loadStatusChart() {
    var box = $('statusChart');
    if (!box) return;
    api('/api/stats/process-status').then(function (data) {
      if (!statusChart) statusChart = echarts.init(box);

      var seriesData = data.list.map(function (item) {
        return { name: item.name, value: item.value, itemStyle: { color: STATUS_COLORS[item.status] } };
      });

      statusChart.setOption({
        tooltip: {
          trigger: 'item',
          backgroundColor: 'rgba(13,34,71,.92)',
          borderColor: 'rgba(247,148,29,.6)',
          textStyle: { color: '#e8f1ff', fontSize: 12 },
          formatter: '{b}：{c}（{d}%）'
        },
        series: [{
          type: 'pie',
          radius: ['45%', '64%'],
          center: ['57%', '52%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#0a1a33', borderWidth: 2 },
          label: {
            show: true,
            position: 'outside',
            color: '#bcd2f5',
            fontSize: 11,
            // 整数百分比标签（如 20%、66%、8%）
            formatter: function (p) { return Math.round(p.percent) + '%'; }
          },
          labelLine: {
            show: true,
            length: 8,
            length2: 10,
            lineStyle: { color: 'rgba(120,160,220,.5)' }
          },
          data: seriesData
        }]
      });

      // 右侧图例：名称 · 数量
      var legendBox = $('statusLegend');
      if (legendBox) {
        legendBox.innerHTML = data.list.map(function (item) {
          return '<div class="legend-item">' +
            '<span class="legend-dot" style="background:' + STATUS_COLORS[item.status] + '"></span>' +
            '<span class="legend-name">' + item.name + '</span>' +
            '<span class="legend-val">· ' + item.value + '</span>' +
          '</div>';
        }).join('');
      }
    }).catch(function () {});
  }

  /* ===================== 近7日报验趋势（柱状图） ===================== */
  var trendChart = null;

  function loadTrendChart() {
    var box = $('trendChart');
    if (!box) return;
    api('/api/stats/report-trend').then(function (data) {
      if (!trendChart) trendChart = echarts.init(box);
      var dataMax = Math.max.apply(null, data.report.concat([0]));

      trendChart.setOption({
        grid: { left: 42, right: 10, top: 18, bottom: 22 },
        tooltip: {
          trigger: 'axis',
          backgroundColor: 'rgba(13,34,71,.92)',
          borderColor: 'rgba(247,148,29,.6)',
          textStyle: { color: '#e8f1ff', fontSize: 12 }
        },
        legend: {
          right: 4, top: 0,
          itemWidth: 12, itemHeight: 8,
          textStyle: { color: '#9fb8e0', fontSize: 11 },
          data: ['报验数量', '通过数量']
        },
        xAxis: {
          type: 'category',
          data: data.dates,
          axisLine: { lineStyle: { color: 'rgba(120,160,220,.35)' } },
          axisLabel: { color: '#9fb8e0', fontSize: 11 },
          axisTick: { show: false }
        },
        yAxis: {
          type: 'value',
          min: 0,
          max: dataMax <= 800 ? 800 : null,
          splitNumber: 4,
          axisLabel: { color: '#9fb8e0', fontSize: 11 },
          splitLine: { lineStyle: { color: 'rgba(120,160,220,.15)' } }
        },
        series: [
          {
            name: '报验数量', type: 'bar', barWidth: 10,
            itemStyle: { color: '#f7941d', borderRadius: [2, 2, 0, 0] },
            data: data.report
          },
          {
            name: '通过数量', type: 'bar', barWidth: 10,
            itemStyle: { color: '#2f7ff5', borderRadius: [2, 2, 0, 0] },
            data: data.pass
          }
        ]
      });
    }).catch(function () {});
  }

  window.addEventListener('resize', function () {
    if (statusChart) statusChart.resize();
    if (trendChart) trendChart.resize();
  });

  /* ===================== 视频九宫格 ===================== */

  /** 工序标签小图标 */
  var TAG_ICON = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#ffd27a" stroke-width="2">' +
    '<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>';

  function loadCameras() {
    var grid = $('videoGrid');
    if (!grid) return;
    api('/api/camera/list').then(function (list) {
      grid.innerHTML = list.map(function (cam) {
        return '<div class="video-card ' + (cam.status ? '' : 'offline') + '" data-id="' + cam.id + '">' +
          '<img class="cover" src="' + cam.cover_img + '" alt="' + cam.name + '">' +
          '<video class="player" muted autoplay playsinline></video>' +
          '<div class="video-tag">' + TAG_ICON + '<span>' + cam.process_name + '</span></div>' +
          '<button class="channel-btn" data-id="' + cam.id + '" data-name="' + cam.name + '">通道 ▸</button>' +
          '<div class="video-time">' + cam.record_time + '</div>' +
          '<div class="offline-mask">' +
            '<div class="signal-icon">' +
              '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#8aa0c2" stroke-width="2">' +
              '<path d="M1 1l22 22M16.7 12.7A6 6 0 0 0 12 11M5 12.5a6 6 0 0 1 3-1.7M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-6-3.4M8.5 16.4a3 3 0 0 1 4 .3"/></svg>' +
            '</div>' +
            '<span>信号丢失</span>' +
          '</div>' +
        '</div>';
      }).join('');

      // 有实时流地址时接入播放器（HLS / FLV），否则展示封面图
      list.forEach(function (cam) {
        if (cam.stream_url) attachStream(grid.querySelector('.video-card[data-id="' + cam.id + '"] .player'), cam.stream_url);
      });
    }).catch(function () {});
  }

  /** 接入实时流：按后缀选择 flv.js / hls.js（预留 WebRTC 容器） */
  function attachStream(videoEl, url) {
    if (!videoEl || !url) return;
    if (url.indexOf('.flv') > -1 && window.flvjs && flvjs.isSupported()) {
      var player = flvjs.createPlayer({ type: 'flv', url: url, isLive: true });
      player.attachMediaElement(videoEl);
      player.load();
      player.play();
      videoEl.style.display = 'block';
    } else if (url.indexOf('.m3u8') > -1) {
      if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
        videoEl.src = url;
        videoEl.style.display = 'block';
      } else if (window.Hls && Hls.isSupported()) {
        var hls = new Hls();
        hls.loadSource(url);
        hls.attachMedia(videoEl);
        videoEl.style.display = 'block';
      }
    }
  }

  /** 通道选择弹窗 */
  var channelModal = $('channelModal');
  if (channelModal) {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('.channel-btn');
      if (!btn) return;
      var camId = btn.getAttribute('data-id');
      var camName = btn.getAttribute('data-name');
      $('channelModalTitle').textContent = camName + ' - 通道切换';
      api('/api/camera/' + camId + '/channel').then(function (data) {
        $('channelList').innerHTML = data.list.map(function (ch) {
          return '<div class="channel-item ' + (ch.channel === data.current ? 'current' : '') + '" data-ch="' + ch.channel + '">' +
            '<span>' + ch.name + '</span>' +
            '<span class="ch-status" style="color:' + (ch.status ? '#2ecc71' : '#ff6b6d') + '">' + (ch.status ? '在线' : '离线') + '</span>' +
          '</div>';
        }).join('');
        channelModal.classList.add('show');
      }).catch(function () {});
    });

    // 点击通道项切换当前通道
    $('channelList').addEventListener('click', function (e) {
      var item = e.target.closest('.channel-item');
      if (!item) return;
      this.querySelectorAll('.channel-item').forEach(function (el) { el.classList.remove('current'); });
      item.classList.add('current');
      toast('已切换至 ' + item.querySelector('span').textContent);
      channelModal.classList.remove('show');
    });
  }

  /* ===================== 底部台账表格 ===================== */
  var tableState = {
    tab: 'process',      // process / worker / report / alarm
    page: 1,
    limit: 5,
    keyword: '',
    status: '',
    sort: 'desc'         // 开工时间排序：asc / desc
  };

  /** 各 Tab 的表头配置（sortable: 点击按开工时间排序） */
  var TAB_COLUMNS = {
    process: [
      { key: 'name', title: '工序名称' },
      { key: 'worker_name', title: '施工员' },
      { key: 'safety_name', title: '安全员' },
      { key: 'start_time', title: '开工时间', sortable: true },
      { key: 'end_time', title: '完工时间' },
      { key: 'status', title: '状态' }
    ],
    worker: [
      { key: 'name', title: '姓名' },
      { key: 'role', title: '角色' },
      { key: 'phone', title: '联系电话' },
      { key: 'online_status', title: '在线状态' }
    ],
    report: [
      { key: 'process_name', title: '工序名称' },
      { key: 'photo_count', title: '报验照片' },
      { key: 'pass_count', title: '通过数量' },
      { key: 'report_date', title: '报验日期' }
    ],
    alarm: [
      { key: 'type', title: '告警类型' },
      { key: 'level', title: '级别' },
      { key: 'content', title: '告警内容' },
      { key: 'handle_status', title: '处理状态' },
      { key: 'created_at', title: '告警时间' }
    ]
  };

  var TAB_API = {
    process: '/api/process/list',
    worker: '/api/worker/list',
    report: '/api/report/list',
    alarm: '/api/alarm/list'
  };

  /** 渲染表头 */
  function renderThead() {
    var thead = $('dataThead');
    if (!thead) return;
    thead.innerHTML = '<tr>' + TAB_COLUMNS[tableState.tab].map(function (col) {
      var arrow = '';
      if (col.sortable) {
        arrow = tableState.sort === 'asc' ? ' ▲' : ' ▼';
      }
      return '<th class="' + (col.sortable ? 'sortable' : '') + '" data-key="' + col.key + '">' + col.title + arrow + '</th>';
    }).join('') + '</tr>';

    // 点击「开工时间」表头切换排序
    thead.querySelectorAll('th.sortable').forEach(function (th) {
      th.addEventListener('click', function () {
        tableState.sort = tableState.sort === 'asc' ? 'desc' : 'asc';
        tableState.page = 1;
        loadTable();
      });
    });
  }

  /** 渲染行（含状态彩色标签） */
  function renderRow(row) {
    return '<tr>' + TAB_COLUMNS[tableState.tab].map(function (col) {
      var val = row[col.key] == null ? '-' : row[col.key];
      if (col.key === 'status') {
        return '<td><span class="st ' + row.status_class + '">' + row.status_text + '</span></td>';
      }
      if (col.key === 'online_status') {
        return '<td><span class="st ' + (row.online_status ? 'st-green' : 'st-gray') + '">' + row.online_text + '</span></td>';
      }
      if (col.key === 'handle_status') {
        return '<td><span class="st ' + (row.handle_status ? 'st-green' : 'st-red') + '">' + row.handle_text + '</span></td>';
      }
      return '<td>' + val + '</td>';
    }).join('') + '</tr>';
  }

  /** 加载表格数据 */
  function loadTable() {
    var tbody = $('dataTbody');
    if (!tbody) return;
    var qs = '?page=' + tableState.page + '&limit=' + tableState.limit;
    if (tableState.tab === 'process') {
      qs += '&status=' + tableState.status + '&keyword=' + encodeURIComponent(tableState.keyword) + '&sort=' + tableState.sort;
    }
    api(TAB_API[tableState.tab] + qs).then(function (data) {
      tbody.innerHTML = data.list.length
        ? data.list.map(renderRow).join('')
        : '<tr><td colspan="' + TAB_COLUMNS[tableState.tab].length + '" style="text-align:center;color:#6c86ad">暂无数据</td></tr>';
      renderPagination(data);
    }).catch(function () {});
  }

  /** 分页 */
  function renderPagination(data) {
    var box = $('pagination');
    if (!box) return;
    var pages = Math.max(1, Math.ceil(data.total / data.limit));
    box.innerHTML =
      '<span>共 ' + data.total + ' 条 / ' + pages + ' 页</span>' +
      '<button class="pg-btn" id="pgPrev"' + (data.page <= 1 ? ' disabled' : '') + '>上一页</button>' +
      '<span>第 ' + data.page + ' 页</span>' +
      '<button class="pg-btn" id="pgNext"' + (data.page >= pages ? ' disabled' : '') + '>下一页</button>';
    $('pgPrev').addEventListener('click', function () {
      if (tableState.page > 1) { tableState.page--; loadTable(); }
    });
    $('pgNext').addEventListener('click', function () {
      if (tableState.page < pages) { tableState.page++; loadTable(); }
    });
  }

  /* ---- 表格工具栏事件 ---- */
  var theadEl = $('dataThead');
  if (theadEl) {
    renderThead();
    loadTable();

    // Tab 切换
    document.querySelectorAll('.table-tabs .tt').forEach(function (tab) {
      tab.addEventListener('click', function () {
        document.querySelectorAll('.table-tabs .tt').forEach(function (t) { t.classList.remove('active'); });
        this.classList.add('active');
        tableState.tab = this.getAttribute('data-tab');
        tableState.page = 1;
        renderThead();
        loadTable();
      });
    });

    // 筛选：工序名称 / 状态
    var kw = $('filterKeyword');
    if (kw) {
      kw.addEventListener('input', function () {
        tableState.keyword = this.value.trim();
        tableState.page = 1;
        loadTable();
      });
    }
    var st = $('filterStatus');
    if (st) {
      st.addEventListener('change', function () {
        tableState.status = this.value;
        tableState.page = 1;
        loadTable();
      });
    }

    // 导出 CSV
    var exportBtn = $('exportBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        window.open('/api/process/export?status=' + tableState.status + '&keyword=' + encodeURIComponent(tableState.keyword), '_blank');
      });
    }
  }

  /* ===================== 新增报验弹窗 ===================== */
  var reportModal = $('reportModal');
  if (reportModal) {
    var addBtn = $('addReportBtn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        // 填充工序下拉
        api('/api/process/list?limit=100').then(function (data) {
          $('reportProcess').innerHTML = data.list.map(function (p) {
            return '<option value="' + p.id + '">' + p.name + '</option>';
          }).join('');
          reportModal.classList.add('show');
        }).catch(function () {});
      });
    }

    $('reportSubmit').addEventListener('click', function () {
      var payload = {
        process_id: Number($('reportProcess').value),
        photo_count: Number($('reportPhotos').value),
        pass_count: Number($('reportPass').value)
      };
      api('/api/report/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function () {
        toast('报验提交成功');
        reportModal.classList.remove('show');
        loadCockpit();
        loadTrendChart();
        if (tableState) loadTable();
      }).catch(function () {});
    });
  }

  /* ===================== 弹窗通用关闭 ===================== */
  document.addEventListener('click', function (e) {
    var closeBtn = e.target.closest('[data-close]');
    if (closeBtn) {
      var mask = $(closeBtn.getAttribute('data-close'));
      if (mask) mask.classList.remove('show');
      return;
    }
    // 点击遮罩空白关闭
    if (e.target.classList && e.target.classList.contains('modal-mask')) {
      e.target.classList.remove('show');
    }
  });

  /* ===================== 消息中心 ===================== */
  var msgList = $('msgList');
  if (msgList) {
    api('/api/message/list').then(function (data) {
      msgList.innerHTML = data.list.map(function (m) {
        return '<div class="msg-item ' + (m.is_read ? '' : 'unread') + '" data-id="' + m.id + '">' +
          '<div class="msg-type">' + m.type + '</div>' +
          '<div class="msg-main">' +
            '<div class="msg-title">' + (m.is_read ? '' : '<span class="unread-dot"></span>') + m.title + '</div>' +
            '<div class="msg-content">' + m.content + '</div>' +
          '</div>' +
          '<div class="msg-time">' + m.created_at + '</div>' +
        '</div>';
      }).join('');
    }).catch(function () {});

    // 点击消息标记已读
    msgList.addEventListener('click', function (e) {
      var item = e.target.closest('.msg-item');
      if (!item || !item.classList.contains('unread')) return;
      api('/api/message/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(item.getAttribute('data-id')) })
      }).then(function () {
        item.classList.remove('unread');
        var dot = item.querySelector('.unread-dot');
        if (dot) dot.remove();
        refreshBadge();
      }).catch(function () {});
    });

    var readAllBtn = $('readAllBtn');
    if (readAllBtn) {
      readAllBtn.addEventListener('click', function () {
        api('/api/message/read', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: 0 })
        }).then(function () {
          toast('已全部标记为已读');
          document.querySelectorAll('.msg-item.unread').forEach(function (el) {
            el.classList.remove('unread');
            var dot = el.querySelector('.unread-dot');
            if (dot) dot.remove();
          });
          refreshBadge();
        }).catch(function () {});
      });
    }
  }

  /* ===================== 总览页：实时告警表 ===================== */
  var overviewAlarmBody = $('overviewAlarmBody');
  if (overviewAlarmBody) {
    api('/api/alarm/list?limit=20').then(function (data) {
      overviewAlarmBody.innerHTML = data.list.map(function (a) {
        return '<tr>' +
          '<td>' + a.type + '</td>' +
          '<td>' + a.level + '</td>' +
          '<td>' + a.content + '</td>' +
          '<td><span class="st ' + (a.handle_status ? 'st-green' : 'st-red') + '">' + a.handle_text + '</span></td>' +
          '<td>' + a.created_at + '</td>' +
        '</tr>';
      }).join('');
    }).catch(function () {});
  }

  /* ===================== 资料导出页 ===================== */
  document.querySelectorAll('.export-link').forEach(function (btn) {
    btn.addEventListener('click', function () {
      window.open(this.getAttribute('data-url'), '_blank');
    });
  });

  /* ===================== 初始化与 30 秒自动刷新 ===================== */
  loadCockpit();
  loadStatusChart();
  loadTrendChart();
  loadCameras();

  setInterval(function () {
    loadCockpit();
    loadStatusChart();
    loadTrendChart();
  }, 30000);
})();
