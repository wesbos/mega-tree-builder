import { installWled } from './server/wled.js'

export default {
  plugins: [{ name: 'local-wled', configureServer: installWled }],
}
