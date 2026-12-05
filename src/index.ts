import { createServer } from 'node:http'
import { createApp } from './app.js'
import { config } from './config/index.js'
import { initRealtime } from './realtime/io.js'

const app = createApp()
const httpServer = createServer(app)

initRealtime(httpServer)

httpServer.listen(config.port, () => {
  console.log(`Mebix API listening on http://localhost:${config.port}`)
})
