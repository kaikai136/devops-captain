<script setup lang="ts">
import { desktopApplications } from '../utils/apps';
</script>
<template>
  <section class="desktop-resource-panel desktop-help">
    <header class="desktop-panel-heading"><div><h2>使用指南</h2><p>所有远程应用连接当前桌面的主机</p></div></header>
    <h3>桌面与窗口</h3><p>单击桌面图标打开应用。终端可打开多个独立会话，其余应用再次打开时恢复已有窗口。拖动标题栏移动窗口，拖动任意边缘或角调整大小；双击标题栏最大化或还原。</p><p>标题栏提供左右分屏按钮。右键标题栏或任务栏应用可还原、分屏、最小化或关闭。点击“显示桌面”隐藏当前窗口，再次点击恢复；原本最小化的窗口保持最小化。</p>
    <h3>快捷键</h3><dl class="desktop-info-list"><dt>Ctrl + Alt + T</dt><dd>新建终端</dd><dt>Ctrl + Alt + F</dt><dd>文件管理</dd><dt>Ctrl + Alt + M</dt><dd>主机监控</dd><dt>Ctrl + Alt + D</dt><dd>显示 / 恢复桌面</dd><dt>Ctrl + Alt + W</dt><dd>切换可见窗口</dd><dt>Esc</dt><dd>关闭应用菜单和右键菜单</dd></dl><p class="desktop-muted">焦点在终端内部时，键盘交给终端。点击桌面或窗口标题栏后使用桌面快捷键。</p>
    <h3>桌面应用</h3><dl class="desktop-info-list"><template v-for="app in desktopApplications.filter(app => !['help', 'settings'].includes(app.id))" :key="app.id"><dt>{{ app.label }}</dt><dd>{{ app.description }}</dd></template></dl>
    <h3>文件与会话</h3><p>文件管理支持目录浏览、上传下载、复制移动、属性、文本编辑和图片预览。编辑文件使用 Ctrl + S 保存；关闭未保存文件会提示。保存冲突可重新加载或确认覆盖。文件操作进行中无法关闭文件窗口。</p><p>最小化终端会保留连接；关闭终端会断开会话。进程终止会先核对进程启动时间，再发送 SIGTERM；服务和容器操作均需要确认并记入审计。Windows 主机使用 RDP，Linux 管理应用不可用。</p>
  </section>
</template>
