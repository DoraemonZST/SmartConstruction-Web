<?php
/**
 * 视图渲染（PHP 原生模板）
 */
class View
{
    /**
     * 渲染页面
     * @param string $template 模板名（resources/views 下）
     * @param array  $vars     模板变量
     * @param string $layout   布局名，传空则不使用布局
     */
    public static function render(string $template, array $vars = [], string $layout = 'layout'): void
    {
        $viewFile = __DIR__ . '/../../resources/views/' . $template . '.php';
        extract($vars);

        ob_start();
        require $viewFile;
        $content = ob_get_clean();

        if ($layout !== '') {
            require __DIR__ . '/../../resources/views/' . $layout . '.php';
        } else {
            echo $content;
        }
    }
}
