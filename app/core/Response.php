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

    /**
     * 401 未授权（未登录 / Token 无效或已过期）
     * 同时设置真实 HTTP 状态码，便于小程序端拦截器识别
     */
    public static function unauthorized(string $msg = '未登录或登录已过期'): void
    {
        http_response_code(401);
        self::json(null, 401, $msg);
    }

    /**
     * 403 无权限（已登录但角色权限不足）
     */
    public static function forbidden(string $msg = '无权限访问'): void
    {
        http_response_code(403);
        self::json(null, 403, $msg);
    }
}
