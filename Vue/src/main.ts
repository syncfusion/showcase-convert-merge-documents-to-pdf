import { createApp } from 'vue';
import { registerLicense } from '@syncfusion/ej2-base';
import './theme.scss';
import './styles.css';
import App from './App.vue';

const licenseKey = import.meta.env.VITE_SYNCFUSION_LICENSE_KEY;
if (licenseKey) registerLicense(licenseKey);

createApp(App).mount('#app');
