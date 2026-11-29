<?php
/**
 * 权限校验：用户 → 角色 → 权限标识（逗号分隔，* 为全部）
 * 权限标识与导航 key 对齐：overview / process / video / message / export / user / site
 */
class Permission
{
    /** 全部权限标识 */
    public static function allKeys(): array
    {
        return ['overview', 'process', 'video', 'message', 'export', 'user', 'site'];
    }

    /** 角色权限标识列表（* 表示全部） */
    public static function rolePerms(int $roleId): array
    {
        if ($roleId <= 0) {
            return ['overview', 'video'];
        }
        $st = Database::pdo()->prepare("SELECT permissions FROM roles WHERE id = ?");
        $st->execute([$roleId]);
        $perms = (string)$st->fetchColumn();
        if ($perms === '' || $perms === false) {
            return ['overview', 'video'];
        }
        return array_values(array_filter(array_map('trim', explode(',', $perms))));
    }

    /** 当前用户是否拥有某权限 */
    public static function can(array $user, string $key): bool
    {
        $perms = self::rolePerms((int)($user['role_id'] ?? 0));
        return in_array('*', $perms, true) || in_array($key, $perms, true);
    }
}
