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

  /** HTML 转义（表格/下拉框输出用户输入时使用） */
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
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

  /* ===================== 问题记录仓库（localStorage） =====================
   * 空鼓声学检测 / 画面检测 两页产生的问题统一记录于此，
   * 由「问题导出」页实时汇总、总结并导出 PDF
   */
  var IssueStore = {
    KEY: 'sc_issues',
    list: function () {
      try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; }
    },
    /** 追加问题记录：{ source, type, position, desc } */
    add: function (issue) {
      var arr = this.list();
      issue.id = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
      issue.time = issue.time || new Date().toLocaleString('zh-CN');
      arr.push(issue);
      localStorage.setItem(this.KEY, JSON.stringify(arr));
      return issue;
    },
    remove: function (id) {
      localStorage.setItem(this.KEY, JSON.stringify(this.list().filter(function (it) { return it.id !== id; })));
    },
    clear: function () {
      localStorage.removeItem(this.KEY);
    }
  };
  window.IssueStore = IssueStore;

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

  /* ===================== 施工画面模块页（多路视频） ===================== */
  function initConstruction() {
    var wrap = document.querySelector('.construction-wrap');
    if (!wrap) return;

    var grid = $('camGrid');
    var layout = 'grid-2';     // grid-2 = 2×2 四画面 / grid-3 = 3×3 九画面
    var destroyers = [];       // 已创建播放器的销毁函数（切换布局 / 刷新时调用）

    /** 解析站点管理配置的视频流：每行「名称,地址」（名称可省略），最多 9 路 */
    function parseStreams() {
      return (wrap.getAttribute('data-streams') || '').split(/\r?\n/).map(function (line) {
        line = line.trim();
        if (!line) return null;
        var i = line.indexOf(',');
        return i > -1
          ? { name: line.slice(0, i).trim(), url: line.slice(i + 1).trim() }
          : { name: '', url: line };
      }).filter(function (s) { return s && s.url; }).slice(0, 9);
    }

    /** rtsp / rtmp 浏览器无法直接播放：
     *  已配置转流网关 → 按「网关/地址」前缀转换为 http-flv / hls 播放；
     *  未配置网关 → 返回空（显示提示占位） */
    function convertStreamUrl(url) {
      var lower = url.toLowerCase();
      if (lower.indexOf('rtsp://') !== 0 && lower.indexOf('rtmp://') !== 0) return url;
      var gateway = (wrap.getAttribute('data-gateway') || '').trim().replace(/\/+$/, '');
      if (!gateway) return '';
      return gateway + '/' + url.replace(/^[a-z]+:\/\//i, '');
    }

    /** 接入视频流：m3u8→hls.js / mp4→原生 video / flv→flv.js / 其余 MJPEG→img；
     *  rtsp / rtmp 经网关转换后按 http-flv 播放 */
    function attachStream(box, rawUrl) {
      var url = convertStreamUrl(rawUrl);
      if (!url) {
        box.innerHTML = '<div class="cam-tip">rtsp / rtmp 流需配置转流网关<br>请到「站点管理 → 视频流转流网关」配置</div>';
        return;
      }

      var lower = url.toLowerCase().split('?')[0];
      var isConverted = url !== rawUrl;

      if (lower.indexOf('.m3u8') > -1) {
        var video = document.createElement('video');
        video.muted = true;
        video.autoplay = true;
        video.playsInline = true;
        box.appendChild(video);
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = url;
        } else if (window.Hls && Hls.isSupported()) {
          var hls = new Hls();
          hls.loadSource(url);
          hls.attachMedia(video);
          destroyers.push(function () { hls.destroy(); });
        } else {
          box.innerHTML = '<div class="cam-tip">当前浏览器不支持 HLS 播放</div>';
          return;
        }
        video.play().catch(function () {});
      } else if (/\.(mp4|webm|ogg)$/.test(lower)) {
        var v2 = document.createElement('video');
        v2.src = url;
        v2.muted = true;
        v2.autoplay = true;
        v2.loop = true;
        v2.playsInline = true;
        box.appendChild(v2);
        v2.play().catch(function () {});
      } else if (lower.indexOf('.flv') > -1 || isConverted) {
        // flv 直连，或 rtsp / rtmp 经网关转换后的 http-flv 流
        if (!(window.flvjs && flvjs.isSupported())) {
          box.innerHTML = '<div class="cam-tip">当前浏览器不支持 FLV 播放</div>';
          return;
        }
        var v3 = document.createElement('video');
        v3.muted = true;
        v3.autoplay = true;
        v3.playsInline = true;
        box.appendChild(v3);
        var player = flvjs.createPlayer({ type: 'flv', url: url, isLive: true });
        player.attachMediaElement(v3);
        player.load();
        player.play();
        destroyers.push(function () { try { player.destroy(); } catch (e) {} });
      } else {
        // MJPEG / 图片流
        var img = document.createElement('img');
        img.src = url;
        img.alt = '视频流';
        box.appendChild(img);
      }
    }

    /** 销毁所有播放器实例（切换布局 / 刷新前调用） */
    function destroyPlayers() {
      destroyers.forEach(function (fn) { try { fn(); } catch (e) {} });
      destroyers = [];
    }

    /** 渲染视频网格：2×2 显示前 4 路，3×3 显示最多 9 路 */
    function render() {
      destroyPlayers();
      var list = parseStreams().slice(0, layout === 'grid-3' ? 9 : 4);
      grid.className = 'cam-grid ' + layout;

      if (!list.length) {
        grid.innerHTML = '<div class="cam-empty">暂未配置视频流，请到「站点管理 → 施工画面视频流」配置</div>';
        return;
      }

      grid.innerHTML = list.map(function (cam, idx) {
        return '<div class="cam-cell">' +
          '<div class="cam-head">' +
            '<span class="cam-no">' + (idx + 1) + '</span>' +
            '<span class="cam-name">' + esc(cam.name || ('画面 ' + (idx + 1))) + '</span>' +
          '</div>' +
          '<div class="cam-body" id="camBody' + idx + '"></div>' +
        '</div>';
      }).join('');

      list.forEach(function (cam, idx) { attachStream($('camBody' + idx), cam.url); });
    }

    /** 2×2 / 3×3 画面布局切换 */
    $('camGrid2Btn').addEventListener('click', function () {
      layout = 'grid-2';
      this.classList.add('active');
      $('camGrid3Btn').classList.remove('active');
      render();
    });
    $('camGrid3Btn').addEventListener('click', function () {
      layout = 'grid-3';
      this.classList.add('active');
      $('camGrid2Btn').classList.remove('active');
      render();
    });
    $('camRefreshBtn').addEventListener('click', function () {
      render();
      toast('视频流已重新加载');
    });

    render();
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

  /* ================================================================
   *  用户中心：Tab / 个人信息 / 用户管理 / 权限配置（角色）
   * ================================================================ */
  var USER_TABS = { profile: 'utabProfile', users: 'utabUsers', roles: 'utabRoles' };
  var userState = { page: 1, limit: 10, keyword: '' };
  var editingUserId = 0;
  var editingRoleId = 0;

  // Tab 切换（仅用户中心页生效）
  if ($('utabProfile')) {
    document.querySelectorAll('.table-tabs .tt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.table-tabs .tt').forEach(function (b) { b.classList.remove('active'); });
        this.classList.add('active');
        Object.keys(USER_TABS).forEach(function (k) {
          var pane = $(USER_TABS[k]);
          if (pane) pane.style.display = (k === btn.getAttribute('data-utab')) ? '' : 'none';
        });
        renderUserActions(btn.getAttribute('data-utab'));
        if (btn.getAttribute('data-utab') === 'users') loadUserTable();
        if (btn.getAttribute('data-utab') === 'roles') loadRoleTable();
      });
    });
    renderUserActions('profile');
    loadProfile();
  }

  // 各 Tab 右侧操作按钮
  function renderUserActions(tab) {
    var box = $('userTabActions');
    if (!box) return;
    if (tab === 'users') {
      box.innerHTML = '<button class="btn btn-orange" id="btnAddUser">+ 新增用户</button>';
      $('btnAddUser').addEventListener('click', function () { openUserModal(0); });
    } else if (tab === 'roles') {
      box.innerHTML = '<button class="btn btn-orange" id="btnAddRole">+ 新增角色</button>';
      $('btnAddRole').addEventListener('click', function () { openRoleModal(0); });
    } else {
      box.innerHTML = '';
    }
  }

  /* ---------- 个人信息 ---------- */
  function loadProfile() {
    if (!window.CURRENT_USER || !$('pfUsername')) return;
    api('/api/user/detail?id=' + window.CURRENT_USER.id).then(function (res) {
      if (!res) return;
      $('pfUsername').value = res.username || '';
      $('pfRealname').value = res.realname || '';
      $('pfPhone').value = res.phone || '';
      $('pfEmail').value = res.email || '';
    });
  }

  var pfSaveBtn = $('pfSaveBtn');
  if (pfSaveBtn) {
    pfSaveBtn.addEventListener('click', function () {
      var newPwd = $('pfNewPwd').value;
      if (newPwd && newPwd !== $('pfNewPwd2').value) { toast('两次输入的新密码不一致'); return; }
      api('/api/user/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: window.CURRENT_USER.id,
          realname: $('pfRealname').value,
          phone: $('pfPhone').value,
          email: $('pfEmail').value,
          old_password: $('pfOldPwd').value,
          new_password: newPwd
        })
      }).then(function () {
        toast('个人信息已保存');
        $('pfOldPwd').value = '';
        $('pfNewPwd').value = '';
        $('pfNewPwd2').value = '';
      });
    });
  }

  /* ---------- 用户管理 ---------- */
  function loadUserTable() {
    var tbody = $('userTableBody');
    if (!tbody) return;
    api('/api/user/list?page=' + userState.page + '&limit=' + userState.limit + '&keyword=' + encodeURIComponent(userState.keyword)).then(function (res) {
      var list = res.list || [];
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty">暂无用户</td></tr>';
      } else {
        tbody.innerHTML = list.map(function (r, i) {
          return '<tr>' +
            '<td>' + (userState.page - 1) * userState.limit + i + 1 + '</td>' +
            '<td>' + esc(r.username) + '</td>' +
            '<td>' + esc(r.realname) + '</td>' +
            '<td>' + esc(r.phone) + '</td>' +
            '<td>' + esc(r.email) + '</td>' +
            '<td>' + esc(r.role_name) + '</td>' +
            '<td><span class="st ' + (r.status ? 'st-green' : 'st-gray') + '">' + r.status_text + '</span></td>' +
            '<td>' + r.created_at + '</td>' +
            '<td class="row-actions">' +
            '<button class="btn btn-sm" data-edit-user="' + r.id + '">编辑</button>' +
            (r.username === 'admin' ? '' : '<button class="btn btn-sm btn-danger" data-del-user="' + r.id + '">删除</button>') +
            '</td></tr>';
        }).join('');
        tbody.querySelectorAll('[data-edit-user]').forEach(function (b) {
          b.addEventListener('click', function () { openUserModal(parseInt(b.getAttribute('data-edit-user'))); });
        });
        tbody.querySelectorAll('[data-del-user]').forEach(function (b) {
          b.addEventListener('click', function () { delUser(parseInt(b.getAttribute('data-del-user'))); });
        });
      }
      renderUserPagination(res.page, Math.ceil(res.total / res.limit));
    });
  }

  function renderUserPagination(page, pages) {
    var box = $('userPagination');
    if (!box) return;
    box.innerHTML = pages <= 1 ? '' :
      '<button class="pg-btn" id="ugPrev"' + (page <= 1 ? ' disabled' : '') + '>上一页</button>' +
      '<span>第 ' + page + ' 页</span>' +
      '<button class="pg-btn" id="ugNext"' + (page >= pages ? ' disabled' : '') + '>下一页</button>';
    $('ugPrev').addEventListener('click', function () {
      if (userState.page > 1) { userState.page--; loadUserTable(); }
    });
    $('ugNext').addEventListener('click', function () {
      if (userState.page < pages) { userState.page++; loadUserTable(); }
    });
  }

  function openUserModal(id) {
    editingUserId = id;
    $('userModalTitle').textContent = id > 0 ? '编辑用户' : '新增用户';
    $('umUsername').disabled = id > 0;
    $('umPassword').placeholder = id > 0 ? '留空则不修改密码' : '不少于 6 位';
    api('/api/role/list').then(function (res) {
      $('umRole').innerHTML = '<option value="0">无角色</option>' +
        (res.list || []).map(function (r) {
          return '<option value="' + r.id + '">' + esc(r.name) + '</option>';
        }).join('');
      if (id > 0) {
        api('/api/user/detail?id=' + id).then(function (d) {
          $('umUsername').value = d.username;
          $('umRealname').value = d.realname;
          $('umPhone').value = d.phone;
          $('umEmail').value = d.email;
          $('umRole').value = d.role_id;
          $('umStatus').value = d.status;
          $('umPassword').value = '';
          $('userModal').classList.add('show');
        });
      } else {
        $('umUsername').value = '';
        $('umPassword').value = '';
        $('umRealname').value = '';
        $('umPhone').value = '';
        $('umEmail').value = '';
        $('umStatus').value = '1';
        $('userModal').classList.add('show');
      }
    });
  }

  var userModalSave = $('userModalSave');
  if (userModalSave) {
    userModalSave.addEventListener('click', function () {
      var data = {
        realname: $('umRealname').value,
        phone: $('umPhone').value,
        email: $('umEmail').value,
        role_id: $('umRole').value,
        status: $('umStatus').value,
        password: $('umPassword').value
      };
      if (editingUserId > 0) {
        data.id = editingUserId;
        api('/api/user/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        }).then(function () {
          toast('用户已更新');
          $('userModal').classList.remove('show');
          loadUserTable();
        });
      } else {
        data.username = $('umUsername').value;
        api('/api/user/add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        }).then(function () {
          toast('用户已新增');
          $('userModal').classList.remove('show');
          loadUserTable();
        });
      }
    });
  }

  function delUser(id) {
    if (!window.confirm('确认删除该用户？')) return;
    api('/api/user/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id })
    }).then(function () {
      toast('用户已删除');
      loadUserTable();
    });
  }

  /* ---------- 权限配置（角色管理） ---------- */
  var PERM_LABELS = {
    overview: '总览', process: '工序台账', video: '视频监视',
    message: '消息中心', export: '资料导出', user: '用户中心', site: '站点管理'
  };

  function loadRoleTable() {
    var tbody = $('roleTableBody');
    if (!tbody) return;
    api('/api/role/list').then(function (res) {
      var list = res.list || [];
      if (!list.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty">暂无角色</td></tr>';
        return;
      }
      tbody.innerHTML = list.map(function (r, i) {
        var perms = r.perms.indexOf('*') >= 0 ? '全部权限' :
          r.perms.map(function (p) { return PERM_LABELS[p] || p; }).join('、') || '无';
        return '<tr>' +
          '<td>' + (i + 1) + '</td>' +
          '<td>' + esc(r.name) + '</td>' +
          '<td>' + esc(perms) + '</td>' +
          '<td>' + esc(r.remark) + '</td>' +
          '<td>' + r.user_count + '</td>' +
          '<td class="row-actions">' +
          '<button class="btn btn-sm" data-edit-role="' + r.id + '">编辑</button>' +
          (r.id === 1 ? '' : '<button class="btn btn-sm btn-danger" data-del-role="' + r.id + '">删除</button>') +
          '</td></tr>';
      }).join('');
      tbody.querySelectorAll('[data-edit-role]').forEach(function (b) {
        b.addEventListener('click', function () { openRoleModal(parseInt(b.getAttribute('data-edit-role'))); });
      });
      tbody.querySelectorAll('[data-del-role]').forEach(function (b) {
        b.addEventListener('click', function () { delRole(parseInt(b.getAttribute('data-del-role'))); });
      });
    });
  }

  function openRoleModal(id) {
    editingRoleId = id;
    $('roleModalTitle').textContent = id > 0 ? '编辑角色' : '新增角色';
    api('/api/role/list').then(function (res) {
      var keys = res.keys || [];
      var role = id > 0 ? (res.list || []).filter(function (r) { return r.id === id; })[0] : null;
      var perms = role ? role.perms : [];
      $('rmPerms').innerHTML = keys.map(function (k) {
        var checked = (perms.indexOf('*') >= 0 || perms.indexOf(k) >= 0) ? 'checked' : '';
        return '<label class="perm-item"><input type="checkbox" value="' + k + '" ' + checked + '> ' + (PERM_LABELS[k] || k) + '</label>';
      }).join('');
      $('rmName').value = role ? role.name : '';
      $('rmRemark').value = role ? role.remark : '';
      $('roleModal').classList.add('show');
    });
  }

  var roleModalSave = $('roleModalSave');
  if (roleModalSave) {
    roleModalSave.addEventListener('click', function () {
      var perms = [];
      $('rmPerms').querySelectorAll('input[type=checkbox]:checked').forEach(function (c) {
        perms.push(c.value);
      });
      api('/api/role/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingRoleId,
          name: $('rmName').value,
          remark: $('rmRemark').value,
          permissions: perms.join(',')
        })
      }).then(function () {
        toast('角色已保存');
        $('roleModal').classList.remove('show');
        loadRoleTable();
      });
    });
  }

  function delRole(id) {
    if (!window.confirm('确认删除该角色？')) return;
    api('/api/role/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: id })
    }).then(function () {
      toast('角色已删除');
      loadRoleTable();
    });
  }

  /* ================================================================
   *  站点管理：配置读取 / 保存 / Logo 上传
   * ================================================================ */
  function showLogoPreview(url) {
    var img = $('scLogoPreview'), empty = $('scLogoEmpty');
    if (!img) return;
    if (url) {
      img.src = url;
      img.style.display = 'inline-block';
      if (empty) empty.style.display = 'none';
    } else {
      img.style.display = 'none';
      if (empty) empty.style.display = 'inline';
    }
  }

  if ($('scSiteName')) {
    // 左侧子菜单切换（基础设置 / 视频配置 / 接口设置 / OSS 存储）
    var menuItems = document.querySelectorAll('.site-menu-item');
    Array.prototype.forEach.call(menuItems, function (item) {
      item.addEventListener('click', function () {
        Array.prototype.forEach.call(menuItems, function (m) { m.classList.remove('active'); });
        item.classList.add('active');
        var secs = document.querySelectorAll('.site-sec');
        Array.prototype.forEach.call(secs, function (s) { s.classList.remove('active'); });
        var sec = document.getElementById(item.getAttribute('data-sec'));
        if (sec) sec.classList.add('active');
      });
    });

    api('/api/site/config').then(function (res) {
      var map = res.map || {};
      $('scSiteName').value = map.site_name || '';
      $('scScreenName').value = map.screen_name || '';
      $('scIcp').value = map.icp || '';
      $('scLogo').value = map.logo || '';
      $('scFooterText').value = map.footer_text || '';
      $('scTechSupport').value = map.tech_support || '';
      $('scDetectStreamUrl').value = map.detect_stream_url || '';
      $('scDetectApiUrl').value = map.detect_api_url || '';
      $('scAcousticApiUrl').value = map.acoustic_api_url || '';
      $('scCameraStreams').value = map.camera_streams || '';
      $('scStreamGateway').value = map.stream_gateway || '';
      $('scOssAccessKeyId').value = map.oss_access_key_id || '';
      $('scOssAccessKeySecret').value = map.oss_access_key_secret || '';
      $('scOssBucket').value = map.oss_bucket || '';
      $('scOssEndpoint').value = map.oss_endpoint || '';
      $('scOssCdnDomain').value = map.oss_cdn_domain || '';
      showLogoPreview(map.logo || '');
    });

    $('scLogoFile').addEventListener('change', function () {
      var file = this.files[0];
      if (!file) return;
      var fd = new FormData();
      fd.append('file', file);
      api('/api/site/logo', { method: 'POST', body: fd }).then(function (data) {
        $('scLogo').value = data.url;
        showLogoPreview(data.url);
        toast('Logo 上传成功');
      }).catch(function () {});
    });

    // 保存按钮（每个分类一个，保存全部配置项）
    Array.prototype.forEach.call(document.querySelectorAll('.sc-save-btn'), function (btn) {
      btn.addEventListener('click', function () {
        api('/api/site/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            site_name: $('scSiteName').value,
            screen_name: $('scScreenName').value,
            icp: $('scIcp').value,
            logo: $('scLogo').value,
            footer_text: $('scFooterText').value,
            tech_support: $('scTechSupport').value,
            detect_stream_url: $('scDetectStreamUrl').value,
            detect_api_url: $('scDetectApiUrl').value,
            acoustic_api_url: $('scAcousticApiUrl').value,
            camera_streams: $('scCameraStreams').value,
            stream_gateway: $('scStreamGateway').value,
            oss_access_key_id: $('scOssAccessKeyId').value,
            oss_access_key_secret: $('scOssAccessKeySecret').value,
            oss_bucket: $('scOssBucket').value,
            oss_endpoint: $('scOssEndpoint').value,
            oss_cdn_domain: $('scOssCdnDomain').value
          })
        }).then(function () {
          toast('站点配置已保存，刷新页面后生效');
        });
      });
    });
  }

  /* ===================== 画面检测模块页 =====================
   * 视频源：YOLO 检测服务 MJPEG 流（{detect_api_url}/video）
   * 状态数据：每 0.5 秒轮询 YOLO 状态 API（{detect_api_url}/api/status），latest_result 驱动检测提示
   * 视频自适应满屏（object-fit: contain），保留旋转/镜像/复位控制
   * 右侧「空鼓检测提示」面板无提示时整体隐藏（视频自动占满），有提示时出现
   * 同一空鼓目标只提示一次（检测框位置去重），提示列表最多保留 20 条、超出自动移除最旧
   */
  function initDetect() {
    var stage = document.querySelector('.detect-stage');
    if (!stage) return;

    // 1) 获取 YOLO API 基础地址并渲染 MJPEG 视频画面
    var apiUrl = (stage.getAttribute('data-api-url') || 'http://127.0.0.1:5000').replace(/\/+$/, '');
    var player = $('detectPlayer');
    var img = document.createElement('img');
    img.src = apiUrl + '/video';
    img.alt = '检测画面';
    player.appendChild(img);

    // 2) 视频画面自适应占满舞台（已用 CSS object-fit: contain）
    function fitFrame() {
      applyRotation();
    }
    window.addEventListener('resize', fitFrame);

    // 3) 旋转 / 镜像反转 / 复位（左下角按钮）
    var rot = 0;
    var flipped = false;
    function applyRotation() {
      var media = player.querySelector('img,video');
      if (!media) return;
      var parts = [];
      if (rot) parts.push('rotate(' + rot + 'deg)');
      if (flipped) parts.push('scaleX(-1)');
      // 旋转 90° 后宽高互换，按舞台尺寸缩放到刚好容纳
      var isVertical = Math.abs(rot % 180) === 90;
      if (isVertical) {
        var sw = stage.clientWidth, sh = stage.clientHeight;
        var cw = media.offsetWidth, ch = media.offsetHeight;
        if (cw && ch) {
          parts.push('scale(' + Math.min(sw / ch, sh / cw) + ')');
        }
      }
      media.style.transform = parts.join(' ');
    }
    var rotateBtn = $('detectRotateBtn');
    if (rotateBtn) {
      rotateBtn.addEventListener('click', function () {
        rot = (rot + 90) % 360;
        applyRotation();
      });
    }
    var rotate180Btn = $('detectRotate180Btn');
    if (rotate180Btn) {
      rotate180Btn.addEventListener('click', function () {
        rot = (rot + 180) % 360;
        applyRotation();
      });
    }
    var flipBtn = $('detectFlipBtn');
    if (flipBtn) {
      flipBtn.addEventListener('click', function () {
        flipped = !flipped;
        flipBtn.classList.toggle('active', flipped);
        applyRotation();
      });
    }
    var resetBtn = $('detectResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        rot = 0;
        flipped = false;
        if (flipBtn) flipBtn.classList.remove('active');
        applyRotation();
      });
    }

    // 4) YOLO 状态 API 轮询（0.5 秒/次），latest_result 驱动检测提示
    var statusDot = $('detectStatusDot');
    var statusText = $('detectStatusText');
    var list = $('detectAlertList');
    var emptyEl = $('detectAlertEmpty');
    var sidebar = document.querySelector('.detect-sidebar');
    var lastFrameId = -1;      // 防重复推送
    var lastIssueTime = 0;     // 连续空鼓报告节流（3s 内不重复记录）
    var alertedTargets = [];   // 已提示过的目标位置（同一目标不重复提示）

    function setStatus(state, text) {
      if (statusDot) { statusDot.className = 'detect-status-dot ' + state; }
      if (statusText) { statusText.textContent = text; }
    }

    function pushDetectAlert(item, silent) {
      if (emptyEl) emptyEl.style.display = 'none';
      var el = document.createElement('div');
      el.className = 'detect-alert';
      el.innerHTML =
        '<div class="detect-alert-title"><span class="dot"></span>检测到空鼓特征，可能存在空鼓现象</div>' +
        '<div class="detect-alert-row"><span class="k">空鼓大小：</span><span class="v">' + esc(item.size || '-') + '</span></div>' +
        '<div class="detect-alert-row"><span class="k">空鼓位置：</span><span class="v">' + esc(item.position || '-') + '</span></div>' +
        (item.time ? '<div class="detect-alert-time">' + esc(item.time) + '</div>' : '');
      list.appendChild(el);
      if (list.children.length > 20) list.removeChild(list.firstElementChild); // 最多保留最近 20 条，超出自动移除最旧
      updateSidebar();
      if (!silent) {
        IssueStore.add({
          source: '画面检测',
          type: '空鼓',
          position: item.position || '-',
          desc: '检测到空鼓特征（空鼓大小：' + (item.size || '-') + '）'
        });
      }
    }
    window.pushDetectAlert = pushDetectAlert;

    /** 已提示目标去重：检测框中心点与已提示目标足够接近（半个目标尺寸内）视为同一目标，不再重复提示 */
    function isSameTarget(d) {
      var cx = (d.x || 0) + (d.w || 0) / 2;
      var cy = (d.y || 0) + (d.h || 0) / 2;
      for (var i = 0; i < alertedTargets.length; i++) {
        var t = alertedTargets[i];
        var dx = cx - (t.x + t.w / 2);
        var dy = cy - (t.y + t.h / 2);
        var tol = Math.max(d.w || 0, d.h || 0, t.w, t.h) * 0.5;
        if (Math.sqrt(dx * dx + dy * dy) <= tol) return true;
      }
      return false;
    }

    /** 右侧「空鼓检测提示」面板：无提示时整体隐藏（视频自动占满），有提示时出现 */
    function updateSidebar() {
      if (!sidebar || !list) return;
      sidebar.style.display = list.querySelectorAll('.detect-alert').length > 0 ? '' : 'none';
    }
    updateSidebar();

    function pollStatus() {
      fetch(apiUrl + '/api/status').then(function (res) {
        return res.json();
      }).then(function (data) {
        if (!data) { setStatus('off', '检测服务未返回数据'); return; }
        var r = data.latest_result || null;
        setStatus('on', (data.running ? '检测服务已连接' : '检测服务已连接 · 检测未运行') + (r ? ' · ' + (r.frame_id || 0) + ' 帧' : ''));

        // 新帧 + 检测到空鼓 → 推送提示弹窗 + 汇入问题记录
        if (r && r.frame_id !== lastFrameId) {
          lastFrameId = r.frame_id;
          if (r.has_hollow) {
            var detections = r.detections || [];
            // 同一目标只提示一次：过滤出未提示过的新目标
            var newOnes = detections.filter(function (d) { return !isSameTarget(d); });
            if (newOnes.length > 0) {
              // 登记新目标（上限 100，防止缓存无限增长）
              newOnes.forEach(function (d) {
                alertedTargets.push({ x: d.x || 0, y: d.y || 0, w: d.w || 0, h: d.h || 0 });
              });
              if (alertedTargets.length > 100) alertedTargets.splice(0, alertedTargets.length - 100);

              // 统计只算本轮新目标
              var count = newOnes.length;
              var newArea = 0, maxArea = 0, firstX = 0, firstY = 0;
              newOnes.forEach(function (d) {
                newArea += d.area || 0;
                if ((d.area || 0) > maxArea) {
                  maxArea = d.area || 0;
                  firstX = d.x || 0;
                  firstY = d.y || 0;
                }
              });
              var ratioPct = r.frame_area
                ? (newArea / r.frame_area * 100).toFixed(2) + '%'
                : (r.total_hollow_ratio_pct || '0%');

              var now = Date.now();
              var silent = (now - lastIssueTime) < 3000; // 3 秒内不重复记录到问题仓库
              if (!silent) lastIssueTime = now;

              pushDetectAlert({
                size: count + ' 处空鼓（总面积 ' + ratioPct + '，最大 ' + Math.round(maxArea) + ' px²）',
                position: '坐标 (' + Math.round(firstX) + ', ' + Math.round(firstY) + ')',
                time: new Date().toLocaleTimeString('zh-CN')
              }, silent);

              // 全屏告警闪烁（空鼓检测到时的视觉强调）
              if (stage) { stage.classList.add('alert-flash'); setTimeout(function () { stage.classList.remove('alert-flash'); }, 600); }
            }
          }
        }
      }).catch(function () {
        setStatus('off', '检测服务连接失败');
      });
    }

    // 启动轮询前先尝试一次连接（每 0.5 秒请求一次状态）
    setStatus('off', '检测服务未连接');
    pollStatus();
    setInterval(pollStatus, 500);

    // 清空提示列表
    var clearBtn = $('detectClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        list.querySelectorAll('.detect-alert').forEach(function (n) { n.remove(); });
        alertedTargets = []; // 清空后允许目标重新提示
        if (emptyEl) emptyEl.style.display = '';
        updateSidebar();
      });
    }

    // 5) 问题上报弹窗
    var reportMask = $('detectReportMask');
    var reportBtn = $('detectReportBtn');
    function closeReport() {
      if (reportMask) reportMask.classList.remove('show');
    }
    if (reportBtn && reportMask) {
      reportBtn.addEventListener('click', function () {
        reportMask.classList.add('show');
      });
      $('detectReportClose').addEventListener('click', closeReport);
      $('drCancelBtn').addEventListener('click', closeReport);
      reportMask.addEventListener('click', function (e) {
        if (e.target === reportMask) closeReport();
      });
      $('drSubmitBtn').addEventListener('click', function () {
        var type = $('drType').value;
        var pos = $('drPos').value.trim();
        var desc = $('drDesc').value.trim();
        if (!pos) { toast('请填写问题位置'); return; }
        IssueStore.add({
          source: '画面检测',
          type: type,
          position: pos,
          desc: desc || (type + '问题，待补充描述')
        });
        $('drPos').value = '';
        $('drDesc').value = '';
        closeReport();
        toast('问题上报成功，已汇入问题导出');
      });
    }
  }

  /* ===================== 数字孪生平台模块页 ===================== */
  function initTwin() {
    var stage = $('twinStage');
    if (!stage) return;

    if (!window.THREE) {
      stage.insertAdjacentHTML('beforeend', '<div class="twin-viewport-empty"><div class="twin-empty-title">3D 引擎加载失败</div><div class="twin-empty-hint">请刷新页面重试</div></div>');
      return;
    }

    /* ===================== 顶部时钟 ===================== */
    var clock = $('twinClock');
    if (clock) {
      (function tick() { clock.textContent = new Date().toLocaleString('zh-CN'); setTimeout(tick, 1000); })();
    }

    /* ===================== 监控天数计算（按项目启动日累加） ===================== */
    var baseDate = new Date('2025-11-01');
    var days = Math.max(1, Math.floor((new Date() - baseDate) / 86400000));
    var md = $('twinMonitorDays');
    if (md) md.textContent = days + ' 天';

    /* ===================== 设置按钮 ===================== */
    var settingsBtn = $('twinSettingsBtn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', function () {
        if (fileInput) fileInput.click();
      });
    }

    /* ===================== Three.js 场景初始化 ===================== */
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a1a33);

    // 天空环境贴图（本地素材，360° 全景背景）
    new THREE.TextureLoader().load('/assets/img/sky.jpg', function (tex) {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      scene.background = tex;
    }, undefined, function () {
      // 加载失败 → 保持默认深色背景
    });

    var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 5000);
    camera.position.set(150, 120, 190);

    var renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    stage.appendChild(renderer.domElement);

    // 不使用光源 / 光影 → 模型材质全部转为 MeshBasicMaterial 平渲

    var controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;
    controls.maxPolarAngle = Math.PI * 0.48;

    function resize() {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      fitModel();
    }
    resize();
    window.addEventListener('resize', resize);

    (function animate() {
      requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    })();

    /* ===================== 模型加载（glb/gltf 本地文件） ===================== */
    var currentModel = null;
    var empty = $('twinEmpty');
    var modelFit = null, fitDistance = 0;

    /** 视口自适应：模型始终完整显示在画面内 */
    function fitModel() {
      if (!modelFit) return;
      var vFov = camera.fov * Math.PI / 180;
      var hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      var dist = modelFit.radius / Math.sin(Math.min(vFov, hFov) / 2) * 1.25;
      var zoomRatio = fitDistance ? camera.position.distanceTo(controls.target) / fitDistance : 1;
      fitDistance = dist;
      var dir = camera.position.clone().sub(controls.target);
      if (dir.lengthSq() < 1e-6) dir.set(1, 0.8, 1);
      dir.normalize();
      controls.target.copy(modelFit.center);
      camera.position.copy(modelFit.center).add(dir.multiplyScalar(dist * zoomRatio));
      controls.update();
    }

    /** 更新 UI 中各处的模型名称 */
    function updateModelUI(name) {
      var elN1 = $('twinModelNameSmall');
      var elBm = $('twinBottombarModel');
      var dot = document.querySelector('.twin-model-dot');
      if (elN1) elN1.textContent = name || '未加载模型';
      if (elBm) elBm.textContent = name ? '当前模型：' + name : '模型未加载';
      if (dot) {
        dot.className = name ? 'twin-model-dot online' : 'twin-model-dot offline';
      }
    }

    function loadModel(url) {
      if (!url) return;
      if (empty) empty.style.display = 'none';
      var loader = new THREE.GLTFLoader();
      loader.load(url, function (gltf) {
        if (currentModel) scene.remove(currentModel);
        currentModel = gltf.scene;

        var box = new THREE.Box3().setFromObject(currentModel);
        var size = box.getSize(new THREE.Vector3());
        var center = box.getCenter(new THREE.Vector3());
        // 按底面最大边等比放大：铺满场景视口（不设网格地面参照）
        var foot = Math.max(size.x, size.z) || 1;
        var scale = 600 / foot;
        currentModel.scale.setScalar(scale);
        currentModel.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        scene.add(currentModel);

        // 无光影平渲：材质全部转为 MeshBasicMaterial
        currentModel.traverse(function (node) {
          if (!node.isMesh) return;
          var isArr = Array.isArray(node.material);
          var list = isArr ? node.material : [node.material];
          var converted = list.map(function (m) {
            return new THREE.MeshBasicMaterial({
              color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
              map: m.map || null,
              vertexColors: m.vertexColors,
              transparent: m.transparent,
              opacity: m.opacity,
              alphaTest: m.alphaTest,
              side: m.side,
              skinning: m.skinning
            });
          });
          node.material = isArr ? converted : converted[0];
        });

        var sph = new THREE.Box3().setFromObject(currentModel).getBoundingSphere(new THREE.Sphere());
        modelFit = { center: sph.center.clone(), radius: sph.radius };
        fitDistance = 0;
        fitModel();
      }, undefined, function () {
        if (empty) {
          empty.style.display = '';
          var et = empty.querySelector('.twin-empty-title');
          var eh = empty.querySelector('.twin-empty-hint');
          if (et) et.textContent = '模型加载失败';
          if (eh) eh.textContent = '请检查文件格式（推荐 glb 单文件）';
        }
      });
    }

    /* ===================== 本地模型选择 → ObjectURL 直接预览 ===================== */
    var fileInput = $('twinModelFile');
    var localModelUrl = '';
    if (fileInput) {
      fileInput.addEventListener('change', function () {
        var file = this.files[0];
        this.value = '';
        if (!file) return;
        var ext = (file.name.split('.').pop() || '').toLowerCase();
        if (ext !== 'glb' && ext !== 'gltf') {
          toast('模型仅支持 glb / gltf 格式（推荐 glb 单文件）');
          return;
        }
        if (localModelUrl) URL.revokeObjectURL(localModelUrl);
        localModelUrl = URL.createObjectURL(file);
        updateModelUI(file.name);
        loadModel(localModelUrl);
        toast('模型已载入（本地预览，未上传服务器）');
      });
    }
  }

  /* ===================== 空鼓声学检测模块页 =====================
   * 上传 m4a/mp3 → Web Audio 解码 → 按每 10 秒切片（末尾不足 10 秒单独成片）
   * → 编码 WAV → 逐片 multipart 提交到站点管理配置的后台接口
   */
  function initAcoustic() {
    var drop = $('acousticDrop');
    if (!drop) return;
    var fileInput = $('acousticFile');
    var tbody = $('acousticTbody');
    var info = $('acousticInfo');
    var slices = [];   // { blob, name, source, index, start, dur, size, status }
    var apiUrl = '';

    /** 秒 → mm:ss */
    function fmtTime(sec) {
      var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    /** 字节 → 可读大小 */
    function fmtSize(bytes) {
      if (bytes >= 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
      return Math.max(1, Math.round(bytes / 1024)) + ' KB';
    }
    /** ArrayBuffer 写入 ASCII 标签 */
    function writeStr(dv, offset, str) {
      for (var i = 0; i < str.length; i++) dv.setUint8(offset + i, str.charCodeAt(i));
    }
    /** AudioBuffer 指定区间 → 16bit PCM WAV Blob */
    function sliceToWav(buf, startSec, durSec) {
      var rate = buf.sampleRate, chs = buf.numberOfChannels;
      var start = Math.floor(startSec * rate);
      var len = Math.min(Math.floor(durSec * rate), buf.length - start);
      var dataSize = len * chs * 2;
      var ab = new ArrayBuffer(44 + dataSize);
      var dv = new DataView(ab);
      writeStr(dv, 0, 'RIFF'); dv.setUint32(4, 36 + dataSize, true); writeStr(dv, 8, 'WAVE');
      writeStr(dv, 12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
      dv.setUint16(22, chs, true); dv.setUint32(24, rate, true);
      dv.setUint32(28, rate * chs * 2, true); dv.setUint16(32, chs * 2, true); dv.setUint16(34, 16, true);
      writeStr(dv, 36, 'data'); dv.setUint32(40, dataSize, true);
      var chData = [];
      for (var c = 0; c < chs; c++) chData.push(buf.getChannelData(c));
      var off = 44;
      for (var i = 0; i < len; i++) {
        for (var c2 = 0; c2 < chs; c2++) {
          var s = Math.max(-1, Math.min(1, chData[c2][start + i]));
          dv.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
          off += 2;
        }
      }
      return new Blob([ab], { type: 'audio/wav' });
    }

    var STATUS_TEXT = { wait: '待提交', doing: '提交中…', ok: '提交成功', fail: '提交失败' };

    /** 渲染切片列表 */
    function renderList() {
      if (!slices.length) {
        tbody.innerHTML = '<tr class="acoustic-empty-row"><td colspan="7">暂无切片，请先上传音频文件</td></tr>';
        return;
      }
      tbody.innerHTML = slices.map(function (s, i) {
        return '<tr>' +
          '<td>' + (i + 1) + '</td>' +
          '<td title="' + esc(s.source) + '">' + esc(s.name) + '</td>' +
          '<td>' + fmtTime(s.start) + ' - ' + fmtTime(s.start + s.dur) + '</td>' +
          '<td>' + s.dur.toFixed(1) + ' 秒</td>' +
          '<td>' + fmtSize(s.size) + '</td>' +
          '<td><audio controls preload="none" src="' + s.url + '"></audio></td>' +
          '<td><span class="acoustic-status ' + s.status + '">' + STATUS_TEXT[s.status] + '</span></td>' +
        '</tr>';
      }).join('');
    }

    /** 解码单个文件并切片 */
    function processFile(file, ctx) {
      return file.arrayBuffer().then(function (ab) {
        return ctx.decodeAudioData(ab);
      }).then(function (buf) {
        var base = file.name.replace(/\.[^.]+$/, '');
        // 每 10 秒一片；末尾不足 10 秒也单独成片
        var idx = 0;
        for (var t = 0; t < buf.duration; t += 10) {
          idx++;
          var dur = Math.min(10, buf.duration - t);
          var blob = sliceToWav(buf, t, dur);
          slices.push({
            blob: blob,
            name: base + '_' + (idx < 10 ? '0' : '') + idx + '.wav',
            source: file.name,
            index: idx,
            start: t,
            dur: dur,
            size: blob.size,
            status: 'wait',
            url: URL.createObjectURL(blob)
          });
        }
      });
    }

    /** 选择/拖入文件 → 顺序解码切片 */
    function handleFiles(fileList) {
      var files = Array.prototype.filter.call(fileList, function (f) {
        return /\.(m4a|mp3)$/i.test(f.name);
      });
      if (!files.length) { toast('仅支持 m4a / mp3 格式音频'); return; }
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      toast('正在解码切分音频…');
      var chain = Promise.resolve();
      files.forEach(function (f) {
        chain = chain.then(function () { return processFile(f, ctx); });
      });
      chain.then(function () {
        renderList();
        toast('切分完成，共生成 ' + slices.length + ' 个切片');
      }).catch(function (e) {
        toast('音频解码失败：' + (e && e.message ? e.message : '格式不支持'));
      });
    }

    drop.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      handleFiles(this.files);
      this.value = '';
    });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('dragover'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('dragover'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      drop.classList.remove('dragover');
      handleFiles(e.dataTransfer.files);
    });

    // 清空列表
    $('acousticClearBtn').addEventListener('click', function () {
      slices.forEach(function (s) { URL.revokeObjectURL(s.url); });
      slices = [];
      renderList();
    });

    // 提交全部切片（逐片 multipart POST 到配置的后台接口）
    $('acousticSubmitBtn').addEventListener('click', function () {
      if (!slices.length) { toast('暂无切片可提交'); return; }
      if (!apiUrl) { toast('请先在「站点管理」配置空鼓音频提交接口'); return; }
      var chain = Promise.resolve();
      slices.forEach(function (s, i) {
        chain = chain.then(function () {
          s.status = 'doing';
          renderList();
          var fd = new FormData();
          fd.append('file', s.blob, s.name);
          fd.append('source', s.source);
          fd.append('index', s.index);
          fd.append('start', s.start.toFixed(3));
          fd.append('duration', s.dur.toFixed(3));
          return fetch(apiUrl, { method: 'POST', body: fd }).then(function (res) {
            s.status = res.ok ? 'ok' : 'fail';
            // 提交成功的切片汇入问题记录（供问题导出页汇总）
            if (res.ok) {
              IssueStore.add({
                source: '空鼓声学检测',
                type: '空鼓待分析',
                position: '-',
                desc: '音频切片 ' + s.name + '（' + fmtTime(s.start) + ' - ' + fmtTime(s.start + s.dur) + '）已提交后台分析'
              });
            }
          }).catch(function () {
            s.status = 'fail';
          }).then(function () {
            renderList();
          });
        });
      });
      chain.then(function () {
        var ok = slices.filter(function (s) { return s.status === 'ok'; }).length;
        toast('提交完成：成功 ' + ok + ' / ' + slices.length + ' 片');
      });
    });

    // 读取站点管理配置的提交接口地址
    api('/api/site/config').then(function (res) {
      apiUrl = (res.map && res.map.acoustic_api_url) || '';
      info.textContent = '提交接口：' + (apiUrl || '未配置（请在「站点管理 → 空鼓音频提交接口」配置，接口后续对接）');
      if (apiUrl) info.classList.add('on');
    }).catch(function () {
      info.textContent = '提交接口：配置读取失败';
    });

    renderList();
  }

  /* ===================== 问题导出模块页 =====================
   * 实时汇总空鼓声学检测 / 画面检测两页的问题记录（IssueStore），
   * 生成总结并导出 PDF（html2canvas → jsPDF）
   */
  function initIssueExport() {
    if (!document.querySelector('.issue-wrap')) return;

    /** 生成总结文本 */
    function buildSummary(all) {
      if (!all.length) return '暂无问题记录。';
      var acoustic = all.filter(function (it) { return it.source === '空鼓声学检测'; }).length;
      var detect = all.length - acoustic;
      // 按类型统计
      var typeMap = {};
      all.forEach(function (it) { typeMap[it.type] = (typeMap[it.type] || 0) + 1; });
      var typeText = Object.keys(typeMap).map(function (k) { return k + ' ' + typeMap[k] + ' 条'; }).join('、');
      // 高频位置 Top3
      var posMap = {};
      all.forEach(function (it) {
        var p = (it.position || '').trim();
        if (p && p !== '-') posMap[p] = (posMap[p] || 0) + 1;
      });
      var topPos = Object.keys(posMap).sort(function (a, b) { return posMap[b] - posMap[a]; }).slice(0, 3);
      var text = '本次共汇总问题 ' + all.length + ' 条，其中空鼓声学检测 ' + acoustic +
        ' 条、画面检测 ' + detect + ' 条；按类型统计：' + typeText + '。';
      if (topPos.length) {
        text += '问题主要集中在：' + topPos.join('、') + '，建议优先安排上述部位的复查与整改跟踪。';
      }
      text += '空鼓声学检测切片已提交后台分析，待接口对接后可回填自动检测结论；画面检测提示与人工上报记录已全部纳入本报告。';
      return text;
    }

    /** 渲染统计 / 表格 / 总结 */
    function render() {
      var all = IssueStore.list();
      var filter = $('issueFilter').value;
      var list = filter ? all.filter(function (it) { return it.source === filter; }) : all;

      $('issueStatTotal').textContent = all.length;
      $('issueStatAcoustic').textContent = all.filter(function (it) { return it.source === '空鼓声学检测'; }).length;
      $('issueStatDetect').textContent = all.filter(function (it) { return it.source === '画面检测'; }).length;
      var types = {};
      all.forEach(function (it) { types[it.type] = 1; });
      $('issueStatTypes').textContent = Object.keys(types).length;
      $('issueReportMeta').textContent = '生成时间：' + new Date().toLocaleString('zh-CN');

      var tbody = $('issueTbody');
      if (!list.length) {
        tbody.innerHTML = '<tr class="issue-empty-row"><td colspan="7">暂无问题记录</td></tr>';
      } else {
        tbody.innerHTML = list.map(function (it, i) {
          return '<tr>' +
            '<td>' + (i + 1) + '</td>' +
            '<td>' + esc(it.source) + '</td>' +
            '<td>' + esc(it.type) + '</td>' +
            '<td>' + esc(it.position) + '</td>' +
            '<td title="' + esc(it.desc) + '">' + esc(it.desc) + '</td>' +
            '<td>' + esc(it.time) + '</td>' +
            '<td><button class="issue-del-btn" data-id="' + esc(it.id) + '">删除</button></td>' +
          '</tr>';
        }).join('');
      }
      $('issueSummary').textContent = buildSummary(all);
    }

    $('issueFilter').addEventListener('change', render);

    // 删除单条记录（事件委托）
    $('issueTbody').addEventListener('click', function (e) {
      var btn = e.target.closest('.issue-del-btn');
      if (!btn) return;
      IssueStore.remove(btn.getAttribute('data-id'));
      render();
      toast('已删除该问题记录');
    });

    // 重新生成总结
    $('issueSummaryBtn').addEventListener('click', function () {
      render();
      toast('总结已生成');
    });

    // 清空全部记录
    $('issueClearBtn').addEventListener('click', function () {
      if (!IssueStore.list().length) { toast('暂无问题记录'); return; }
      if (!window.confirm('确定清空全部问题记录？此操作不可恢复')) return;
      IssueStore.clear();
      render();
      toast('问题记录已清空');
    });

    // 导出 PDF（html2canvas 截取报告区 → jsPDF 输出，超长自动分页）
    $('issuePdfBtn').addEventListener('click', function () {
      var target = $('issueReport');
      if (!window.html2canvas || !window.jspdf) { toast('PDF 组件未加载'); return; }
      toast('正在生成 PDF…');
      html2canvas(target, { scale: 2, backgroundColor: '#ffffff' }).then(function (canvas) {
        var pdf = new window.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        var pw = pdf.internal.pageSize.getWidth();
        var ph = pdf.internal.pageSize.getHeight();
        var imgW = pw - 16;
        var imgH = canvas.height * imgW / canvas.width;
        var pageH = ph - 16;
        var imgData = canvas.toDataURL('image/jpeg', 0.92);
        var pages = Math.max(1, Math.ceil(imgH / pageH));
        for (var i = 0; i < pages; i++) {
          if (i > 0) pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 8, 8 - i * pageH, imgW, imgH);
        }
        pdf.save('问题检测汇总报告.pdf');
        toast('PDF 导出成功');
      }).catch(function () {
        toast('PDF 生成失败');
      });
    });

    // 跨页实时汇总：窗口聚焦 / 其他页写入 storage 时刷新
    window.addEventListener('focus', render);
    window.addEventListener('storage', render);
    render();
  }

  /* ===================== 初始化与 30 秒自动刷新 ===================== */
  loadCockpit();
  loadStatusChart();
  loadTrendChart();
  initDetect();
  initTwin();
  initAcoustic();
  initIssueExport();
  initConstruction();

  setInterval(function () {
    loadCockpit();
    loadStatusChart();
    loadTrendChart();
  }, 30000);
})();
