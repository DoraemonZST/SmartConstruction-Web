<?php
/**
 * 页面控制器：渲染各导航页面
 * 视频监视（/video）为主大屏页面
 */
class PageController
{
    /** 总览页 */
    public function overview(): void
    {
        View::render('overview', ['menuKey' => 'overview']);
    }

    /** 工序台账页（独立全屏表格） */
    public function process(): void
    {
        View::render('process', ['menuKey' => 'process']);
    }

    /** 视频监视主大屏 */
    public function video(): void
    {
        View::render('dashboard', ['menuKey' => 'video']);
    }

    /** 消息中心 */
    public function message(): void
    {
        View::render('message', ['menuKey' => 'message']);
    }

    /** 资料导出 */
    public function export(): void
    {
        View::render('export', ['menuKey' => 'export']);
    }
}
