import { createApp } from 'vue';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import 'element-plus/dist/index.css';
import './styles/terminal.css';
import './styles/base/element-plus-theme.css';
import './styles/base/element-plus-overrides.css';
import './styles/host-desktop.css';
import HostDesktopPage from './features/desktop/components/HostDesktopPage.vue';

createApp(HostDesktopPage).use(ElementPlus, { locale: zhCn }).mount('#host-desktop-app');
