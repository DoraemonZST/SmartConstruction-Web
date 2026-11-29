<?php
/**
 * API 令牌服务：签发 / 校验（滑动续期）/ 刷新（轮换）/ 吊销 / 清理
 * 表：api_tokens（仅存 sha256 哈希，不落明文）
 * 约定：access token TTL 7200 秒（剩余不足 3600 秒时自动滑动续期，token 值不变、客户端无感）；
 *       refresh token TTL 30 天，刷新时轮换（旧 refresh 立即失效，防重放）。
 */
class TokenService
{
    /** access token 有效期（秒） */
    const ACCESS_TTL = 7200;
    /** refresh token 有效期（秒） */
    const REFRESH_TTL = 2592000;
    /** access token 剩余不足该秒数时自动滑动续期 */
    const RENEW_BEFORE = 3600;

    /**
     * 签发 token 对
     * @param int    $userId 用户ID
     * @param string $client 客户端标识（mp/h5/web 等）
     * @return array { token, refresh_token, expires_in, refresh_expires_in }
     */
    public static function issue(int $userId, string $client = ''): array
    {
        $raw    = bin2hex(random_bytes(32));
        $rawRef = bin2hex(random_bytes(32));
        $now    = time();
        Database::pdo()->prepare(
            "INSERT INTO api_tokens (user_id, token_hash, refresh_token_hash, access_expire_at, refresh_expire_at, client, last_used_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW())"
        )->execute([
            $userId,
            hash('sha256', $raw),
            hash('sha256', $rawRef),
            date('Y-m-d H:i:s', $now + self::ACCESS_TTL),
            date('Y-m-d H:i:s', $now + self::REFRESH_TTL),
            mb_substr($client, 0, 50),
        ]);
        return [
            'token'              => $raw,
            'refresh_token'      => $rawRef,
            'expires_in'         => self::ACCESS_TTL,
            'refresh_expires_in' => self::REFRESH_TTL,
        ];
    }

    /**
     * 校验 access token（有效性 + 用户身份匹配 + 滑动续期）
     * @param string $raw 客户端持有的明文 token
     * @return array|null 用户行 {id, username, realname, phone, email, role_id, status}；无效/过期/用户禁用返回 null
     */
    public static function validate(string $raw): ?array
    {
        if ($raw === '' || strlen($raw) > 128) {
            return null;
        }
        $pdo = Database::pdo();
        $st  = $pdo->prepare(
            "SELECT t.id AS token_id, t.access_expire_at,
                    u.id, u.username, u.realname, u.phone, u.email, u.role_id, u.status
             FROM api_tokens t
             JOIN users u ON u.id = t.user_id
             WHERE t.token_hash = ?"
        );
        $st->execute([hash('sha256', $raw)]);
        $row = $st->fetch();
        if (!$row || strtotime((string)$row['access_expire_at']) < time() || (int)$row['status'] !== 1) {
            return null;
        }

        // 滑动续期 + 更新最近使用时间
        if (strtotime((string)$row['access_expire_at']) - time() < self::RENEW_BEFORE) {
            $pdo->prepare("UPDATE api_tokens SET access_expire_at = ?, last_used_at = NOW() WHERE id = ?")
                ->execute([date('Y-m-d H:i:s', time() + self::ACCESS_TTL), (int)$row['token_id']]);
        } else {
            $pdo->prepare("UPDATE api_tokens SET last_used_at = NOW() WHERE id = ?")
                ->execute([(int)$row['token_id']]);
        }

        unset($row['token_id'], $row['access_expire_at']);
        $row['id']      = (int)$row['id'];
        $row['role_id'] = (int)$row['role_id'];
        $row['status']  = (int)$row['status'];
        return $row;
    }

    /**
     * 用 refresh token 轮换刷新：校验有效期 → 吊销旧记录 → 签发新 token 对
     * @param string $rawRefresh 明文 refresh token
     * @return array|null 同 issue() 结构；无效/过期返回 null
     */
    public static function refresh(string $rawRefresh): ?array
    {
        if ($rawRefresh === '' || strlen($rawRefresh) > 128) {
            return null;
        }
        $pdo = Database::pdo();
        $st  = $pdo->prepare(
            "SELECT t.id, t.user_id, t.client, t.refresh_expire_at, u.status
             FROM api_tokens t
             JOIN users u ON u.id = t.user_id
             WHERE t.refresh_token_hash = ?"
        );
        $st->execute([hash('sha256', $rawRefresh)]);
        $row = $st->fetch();
        if (!$row || strtotime((string)$row['refresh_expire_at']) < time() || (int)$row['status'] !== 1) {
            return null;
        }
        // 轮换：先吊销旧记录（旧 refresh 复用即失效）
        $pdo->prepare("DELETE FROM api_tokens WHERE id = ?")->execute([(int)$row['id']]);
        return self::issue((int)$row['user_id'], (string)$row['client']);
    }

    /**
     * 吊销单个 access token（退出登录）
     * @param string $raw 明文 token；无效值静默忽略
     */
    public static function revoke(string $raw): void
    {
        if ($raw === '') {
            return;
        }
        Database::pdo()->prepare("DELETE FROM api_tokens WHERE token_hash = ?")
            ->execute([hash('sha256', $raw)]);
    }

    /**
     * 吊销用户全部 token（用户禁用/删除/改密时可调用）
     */
    public static function revokeAll(int $userId): void
    {
        Database::pdo()->prepare("DELETE FROM api_tokens WHERE user_id = ?")->execute([$userId]);
    }

    /**
     * 清理过期记录（refresh 过期后永久不可用）；登录时机顺带调用
     */
    public static function gc(): void
    {
        Database::pdo()->exec("DELETE FROM api_tokens WHERE refresh_expire_at < NOW()");
    }
}
