<?php
/**
 * 工序台账控制器
 */
class ProcessController
{
    /**
     * 工序分页列表
     * GET /api/process/list
     * 入参：page（页码，默认1）、limit（每页条数，默认10）、
     *       status（状态筛选，空=全部，0/1/2/3）、keyword（工序名称模糊筛选）、
     *       sort（start_time 排序：asc/desc，默认 desc）
     * 返回 data：{ list: [...], total, page, limit }
     * list 元素：{ id, name, worker_name, safety_name, start_time, end_time, status, status_text, progress }
     */
    public function list(): void
    {
        $page    = max(1, (int)($_GET['page'] ?? 1));
        $limit   = min(100, max(1, (int)($_GET['limit'] ?? 10)));
        $keyword = trim($_GET['keyword'] ?? '');
        $status  = $_GET['status'] ?? '';
        $sort    = strtolower($_GET['sort'] ?? 'desc') === 'asc' ? 'ASC' : 'DESC';

        $where = [];
        $args  = [];
        if ($status !== '' && $status !== null && in_array((int)$status, [0, 1, 2, 3], true)) {
            $where[] = 'p.status = ?';
            $args[]  = (int)$status;
        }
        if ($keyword !== '') {
            $where[] = 'p.name LIKE ?';
            $args[]  = '%' . $keyword . '%';
        }
        $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';
        $pdo = Database::pdo();

        // 总数
        $st = $pdo->prepare("SELECT COUNT(*) FROM process p {$whereSql}");
        $st->execute($args);
        $total = (int)$st->fetchColumn();

        // 当前页数据（联查施工员/安全员姓名）
        $sql = "SELECT p.id, p.name, p.start_time, p.end_time, p.status, p.progress,
                       w.name AS worker_name, s.name AS safety_name
                FROM process p
                LEFT JOIN worker w ON w.id = p.worker_id
                LEFT JOIN worker s ON s.id = p.safety_id
                {$whereSql}
                ORDER BY p.start_time IS NULL, p.start_time {$sort}, p.sort ASC
                LIMIT {$limit} OFFSET " . (($page - 1) * $limit);
        $st = $pdo->prepare($sql);
        $st->execute($args);
        $list = $st->fetchAll();

        $cfg = require __DIR__ . '/../config.php';
        foreach ($list as &$row) {
            $row['status']      = (int)$row['status'];
            $row['progress']    = (int)$row['progress'];
            $row['status_text'] = $cfg['status'][$row['status']]['name'];
            $row['status_class'] = $cfg['status'][$row['status']]['class'];
        }

        Response::json(['list' => $list, 'total' => $total, 'page' => $page, 'limit' => $limit]);
    }

    /**
     * 资料导出 CSV（工序台账 / 报验趋势 / 告警记录）
     * GET /api/process/export?type=process|report|alarm&status=&keyword=
     * 入参：type（导出类型，默认 process）、status、keyword（仅 type=process 时有效）
     * 返回：CSV 文件流（带 UTF-8 BOM，Excel 可直接打开）
     */
    public function export(): void
    {
        $type    = $_GET['type'] ?? 'process';
        $keyword = trim($_GET['keyword'] ?? '');
        $status  = $_GET['status'] ?? '';
        $cfg     = require __DIR__ . '/../config.php';
        $pdo     = Database::pdo();

        // 文件名按导出类型区分（必须在任何输出之前设置响应头）
        $fileMap = ['report' => 'report_', 'alarm' => 'alarm_'];
        $prefix  = $fileMap[$type] ?? 'process_';
        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename=' . $prefix . date('Ymd_His') . '.csv');

        $out = fopen('php://output', 'w');
        fwrite($out, "\xEF\xBB\xBF"); // UTF-8 BOM

        if ($type === 'report') {
            // 报验趋势：按日报验/通过数量汇总
            fputcsv($out, ['报验日期', '报验数量', '通过数量']);
            $st = $pdo->query("SELECT report_date, SUM(photo_count) AS photo_count, SUM(pass_count) AS pass_count
                    FROM report GROUP BY report_date ORDER BY report_date ASC");
            while ($row = $st->fetch()) {
                fputcsv($out, [$row['report_date'], $row['photo_count'], $row['pass_count']]);
            }
        } elseif ($type === 'alarm') {
            // 告警记录
            fputcsv($out, ['告警类型', '级别', '内容', '处理状态', '产生时间']);
            $st = $pdo->query("SELECT type, level, content, handle_status, created_at FROM alarm ORDER BY created_at DESC");
            while ($row = $st->fetch()) {
                fputcsv($out, [
                    $row['type'], $row['level'], $row['content'],
                    (int)$row['handle_status'] === 1 ? '已处理' : '待处理', $row['created_at'],
                ]);
            }
        } else {
            // 工序台账（支持 status / keyword 筛选）
            $where = [];
            $args  = [];
            if ($status !== '' && $status !== null && in_array((int)$status, [0, 1, 2, 3], true)) {
                $where[] = 'p.status = ?';
                $args[]  = (int)$status;
            }
            if ($keyword !== '') {
                $where[] = 'p.name LIKE ?';
                $args[]  = '%' . $keyword . '%';
            }
            $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

            fputcsv($out, ['工序名称', '施工员', '安全员', '开工时间', '完工时间', '状态']);
            $st = $pdo->prepare("SELECT p.name, w.name AS worker_name, s.name AS safety_name, p.start_time, p.end_time, p.status
                    FROM process p
                    LEFT JOIN worker w ON w.id = p.worker_id
                    LEFT JOIN worker s ON s.id = p.safety_id
                    {$whereSql} ORDER BY p.sort ASC");
            $st->execute($args);
            while ($row = $st->fetch()) {
                fputcsv($out, [
                    $row['name'], $row['worker_name'], $row['safety_name'],
                    $row['start_time'], $row['end_time'], $cfg['status'][(int)$row['status']]['name'],
                ]);
            }
        }
        fclose($out);
        exit;
    }

    /**
     * 新增报验
     * POST /api/report/add
     * 入参（JSON/POST）：process_id（工序ID）、photo_count（照片数）、pass_count（通过数）
     * 返回 data：{ id }
     */
    public function addReport(): void
    {
        $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
        $processId = (int)($input['process_id'] ?? 0);
        $photoCount = max(0, (int)($input['photo_count'] ?? 0));
        $passCount  = max(0, (int)($input['pass_count'] ?? 0));

        $st = Database::pdo()->prepare("SELECT id, project_id FROM process WHERE id = ?");
        $st->execute([$processId]);
        $process = $st->fetch();
        if (!$process) {
            Response::error('工序不存在', 404);
        }
        if ($passCount > $photoCount) {
            Response::error('通过数量不能大于照片数量');
        }

        $st = Database::pdo()->prepare("INSERT INTO report (project_id, process_id, photo_count, pass_count, report_date) VALUES (?, ?, ?, ?, CURDATE())");
        $st->execute([$process['project_id'], $processId, $photoCount, $passCount]);
        Response::json(['id' => (int)Database::pdo()->lastInsertId()]);
    }
}
