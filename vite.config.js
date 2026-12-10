import { designHandler } from './server/design.js'
import { installWled } from './server/wled.js'

export default {
  plugins: [{ name: 'local-wled', configureServer(server) {
    installWled(server)
    server.middlewares.use('/api/design', designHandler())
  } }],
}
