<?php
/**
 * 摄像头控制器
 */
class CameraController
{
    /**
     * 摄像头列表
     * GET /api/camera/list
     * 返回 data：[{ id, name, process_name, stream_url, cover_img, status, channel, record_time }...]
     */
    public function list(): void
    {
        $rows = Database::pdo()->query("SELECT id, name, process_name, stream_url, cover_img, status, channel, record_time FROM camera ORDER BY id")->fetchAll();
        Response::json($rows);
    }

    /**
     * 某摄像头的通道列表
     * GET /api/camera/{id}/channel
     * 入参：id 路径参数（摄像头ID）
     * 返回 data：[{ channel, name, status }...]
     */
    public function channels(array $params): void
    {
        $id = (int)($params['id'] ?? 0);
        $st = Database::pdo()->prepare("SELECT id, name, channel, status FROM camera WHERE id = ?");
        $st->execute([$id]);
        $cam = $st->fetch();
        if (!$cam) {
            Response::error('摄像头不存在', 404);
        }

        // 按通道数量展开通道列表（通道 1 为当前主通道）
        $list = [];
        $total = max(1, (int)$cam['channel']);
        for ($i = 1; $i <= $total; $i++) {
            $list[] = [
                'channel' => $i,
                'name'    => $cam['name'] . ' - 通道' . $i,
                'status'  => $i === 1 ? (int)$cam['status'] : 1,
            ];
        }
        Response::json(['camera_id' => $id, 'current' => 1, 'list' => $list]);
    }
}
