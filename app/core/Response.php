<?php
/**
 * 统一响应封装
 * JSON 返回结构：{ code: 0, msg: "ok", data: {...} }
 */
class Response
{
    /**
     * 输出 JSON
     * @param mixed  $data 业务数据
     * @param int    $code 业务码：0-成功
     * @param string $msg  提示语
     */
    public static function json($data = null, int $code = 0, string $msg = 'ok'): void
    {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['code' => $code, 'msg' => $msg, 'data' => $data], JSON_UNESCAPED_UNICODE);
        exit;
    }

    /**
     * 输出错误
     */
    public static function error(string $msg, int $code = 1): void
    {
        self::json(null, $code, $msg);
    }
}
