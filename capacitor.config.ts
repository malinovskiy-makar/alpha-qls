import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'ru.qls.alfamatch',
  appName: 'Альфа Мэтч',
  webDir: 'dist',
  // scrollEnabled: false — сама WebView не пружинит и не тянется, листаются только экраны внутри
  ios: { contentInset: 'never', backgroundColor: '#0B0B0D', scrollEnabled: false },
}

export default config
