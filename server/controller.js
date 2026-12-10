import { controllerServer } from './wled-ui.js'

const { TREE_HOST: host, TREE_LOGIN: login, WLED_IP: ip = '192.168.1.188' } = process.env
if (!/^[a-z0-9.-]+\.ts\.net$/.test(host)) throw Error('Set TREE_HOST for Tailscale Serve.')
controllerServer({ host, login, ip }).listen(47183, '127.0.0.1')
