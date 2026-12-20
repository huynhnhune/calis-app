import type { CapacitorConfig } from '@capacitor/cli';
const config: CapacitorConfig = {
  appId: 'vn.calislvt.app', appName: 'Calis LVT', webDir: '../web/dist-ios', backgroundColor: '#EDF0EB',
  ios: { contentInset: 'never' },
  plugins: { PushNotifications: { presentationOptions: ['banner', 'list', 'sound'] } },
};
export default config;
