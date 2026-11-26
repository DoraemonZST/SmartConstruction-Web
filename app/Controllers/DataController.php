<?php
/**
 * 通用数据控制器：人员 / 报验 / 告警 / 消息
 */
class DataController
{
    /**
     * 施工员/安全员分页列表
     * GET /api/worker/list?page=&limit=
     * 返回 data：{ list: [{id, name, role, phone, online_status, online_text}], total, page, limit }
     */
    public function workerList(): void
    {
        [$page, $limit] = $this->paging();
        $pdo = Database::pdo();
        $total = (int)$pdo->query("SELECT COUNT(*) FROM worker")->fetchColumn();
        $st = $pdo->prepare("SELECT id, name, role, phone, online_status FROM worker ORDER BY online_status DESC, id LIMIT {$limit} OFFSET " . (($page - 1) * $limit));
        $st->execute();
        $list = $st->fetchAll();
        foreach ($list as &$row) {
            $row['online_status'] = (int)$row['online_status'];
            $row['online_text']   = $row['online_status'] ? '在线' : '离线';
        }
        Response::json(['list' => $list, 'total' => $total, 'page' => $page, 'limit' => $limit]);
    }

    /**
     * 实时报验分页列表
     * GET /api/report/list?page=&limit=
     * 返回 data：{ list: [{id, process_name, photo_count, pass_count, report_date}], total, page, limit }
     */
    public function reportList(): void
    {
        [$page, $limit] = $this->paging();
        $pdo = Database::pdo();
        $total = (int)$pdo->query("SELECT COUNT(*) FROM report")->fetchColumn();
        $st = $pdo->prepare("SELECT r.id, p.name AS process_name, r.photo_count, r.pass_count, r.report_date
                             FROM report r LEFT JOIN process p ON p.id = r.process_id
                             ORDER BY r.report_date DESC, r.id DESC LIMIT {$limit} OFFSET " . (($page - 1) * $limit));
        $st->execute();
        $list = $st->fetchAll();
        foreach ($list as &$row) {
            $row['photo_count'] = (int)$row['photo_count'];
            $row['pass_count']  = (int)$row['pass_count'];
        }
        Response::json(['list' => $list, 'total' => $total, 'page' => $page, 'limit' => $limit]);
    }

    /**
     * 实时告警分页列表
     * GET /api/alarm/list?page=&limit=
     * 返回 data：{ list: [{id, type, level, content, handle_status, handle_text, created_at}], total, page, limit }
     */
    public function alarmList(): void
    {
        [$page, $limit] = $this->paging();
        $pdo = Database::pdo();
        $total = (int)$pdo->query("SELECT COUNT(*) FROM alarm")->fetchColumn();
        $st = $pdo->prepare("SELECT id, type, level, content, handle_status, created_at FROM alarm ORDER BY handle_status ASC, created_at DESC LIMIT {$limit} OFFSET " . (($page - 1) * $limit));
        $st->execute();
        $list = $st->fetchAll();
        foreach ($list as &$row) {
            $row['handle_status'] = (int)$row['handle_status'];
            $row['handle_text']   = $row['handle_status'] ? '已处理' : '待处理';
        }
        Response::json(['list' => $list, 'total' => $total, 'page' => $page, 'limit' => $limit]);
    }

    /**
     * 消息中心列表
     * GET /api/message/list
     * 返回 data：{ list: [{id, type, title, content, is_read, created_at}], unread }
     */
    public function messageList(): void
    {
        $pdo = Database::pdo();
        $list = $pdo->query("SELECT id, type, title, content, is_read, created_at FROM message ORDER BY is_read ASC, created_at DESC")->fetchAll();
        foreach ($list as &$row) {
            $row['is_read'] = (int)$row['is_read'];
        }
        $unread = (int)$pdo->query("SELECT COUNT(*) FROM message WHERE is_read = 0")->fetchColumn();
        Response::json(['list' => $list, 'unread' => $unread]);
    }

    /**
     * 标记消息已读
     * POST /api/message/read  入参：id（消息ID，传 0 表示全部已读）
     */
    public function messageRead(): void
    {
        $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
        $id = (int)($input['id'] ?? 0);
        if ($id > 0) {
            Database::pdo()->prepare("UPDATE message SET is_read = 1 WHERE id = ?")->execute([$id]);
        } else {
            Database::pdo()->exec("UPDATE message SET is_read = 1");
        }
        Response::json(true);
    }

    /**
     * 解析分页参数
     * @return array [page, limit]
     */
    private function paging(): array
    {
        $page  = max(1, (int)($_GET['page'] ?? 1));
        $limit = min(100, max(1, (int)($_GET['limit'] ?? 10)));
        return [$page, $limit];
    }
}
