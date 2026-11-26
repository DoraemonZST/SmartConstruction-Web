<?php
/**
 * API 接口路由
 * 格式：'METHOD /path/{param}' => [控制器类, 方法名]
 * JSON 返回结构：{ code: 0, msg: "ok", data: {...} }
 */
return [
    // 统计
    'GET  /api/stats/overview'        => [StatController::class, 'overview'],
    'GET  /api/stats/process-status'  => [StatController::class, 'processStatus'],
    'GET  /api/stats/report-trend'    => [StatController::class, 'reportTrend'],

    // 视频
    'GET  /api/camera/list'           => [CameraController::class, 'list'],
    'GET  /api/camera/{id}/channel'   => [CameraController::class, 'channels'],

    // 工序台账
    'GET  /api/process/list'          => [ProcessController::class, 'list'],
    'GET  /api/process/export'        => [ProcessController::class, 'export'],

    // 报验
    'POST /api/report/add'            => [ProcessController::class, 'addReport'],

    // 底部 Tab 数据
    'GET  /api/worker/list'           => [DataController::class, 'workerList'],
    'GET  /api/report/list'           => [DataController::class, 'reportList'],
    'GET  /api/alarm/list'            => [DataController::class, 'alarmList'],

    // 消息
    'GET  /api/message/list'          => [DataController::class, 'messageList'],
    'POST /api/message/read'          => [DataController::class, 'messageRead'],
];
