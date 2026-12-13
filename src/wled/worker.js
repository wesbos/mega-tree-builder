import { treeLookSimulation } from './tree-looks.js'
import { makeSimulation } from './simulator.js'

let sim
self.onmessage = async ({ data }) => {
  try {
    if (data.settings) {
      const settings = data.settings
      if (settings.id === 53 && !settings.gif) {
        const response = await fetch('/wled/wink.gif')
        if (!response.ok) throw Error('Could not load the sample GIF.')
        settings.gif = await response.arrayBuffer()
      }
      sim = settings.staticPattern
        ? treeLookSimulation(settings.staticPattern, settings.width, settings.height, settings.angle)
        : makeSimulation(settings)
    }
    const rgb = sim.frame(data.time).slice()
    self.postMessage({ rgb, matrix: sim.matrix, star: sim.star }, [rgb.buffer])
  } catch (error) {
    self.postMessage({ error: error.message })
  }
}
