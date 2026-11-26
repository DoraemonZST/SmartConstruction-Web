/**
 * 大屏等比缩放
 * 将 1920×1080 设计稿画布等比缩放并居中铺满浏览器窗口
 */
(function () {
  function resize() {
    var el = document.getElementById('screen');
    if (!el) return;
    var scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    el.style.transform = 'scale(' + scale + ')';
    el.style.left = Math.max(0, (window.innerWidth - 1920 * scale) / 2) + 'px';
    el.style.top = Math.max(0, (window.innerHeight - 1080 * scale) / 2) + 'px';
  }
  window.addEventListener('resize', resize);
  window.addEventListener('DOMContentLoaded', resize);
  resize();
})();
