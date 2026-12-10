import { cutSheet } from './cut-sheet.js'
import { hardware, frameLayout, savedHardware } from './layout.js'

export function setupFrameDialog(tree, refreshPreview, capturePreview) {
  const $ = (id) => document.getElementById(id)
  const dialog = $('frame-dialog'),
    form = $('frame-options'),
    status = $('frame-status')
  let cancelExport
  function settings() {
    return Object.fromEntries(
      Object.keys(hardware).map((key) => [
        key,
        form.elements[key].valueAsNumber,
      ])
    )
  }
  const saved = savedHardware()
  for (const [key, fallback] of Object.entries(hardware))
    form.elements[key].value = saved?.[key] ?? fallback
  function download(blob, filename) {
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement('a'), {
      href: url,
      download: filename,
    })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 60000)
  }
  function currentCutSheet() {
    if (!form.checkValidity()) throw Error('Check the hardware measurements.')
    return cutSheet(frameLayout(tree, settings())).text
  }
  function downloadCutSheet() {
    download(new Blob([currentCutSheet()], { type: 'text/plain;charset=utf-8' }), 'CUT-SHEET.txt')
    return 'CUT-SHEET.txt'
  }
  $('frame-cut-sheet').onclick = () => {
    if (!form.reportValidity()) return
    try { downloadCutSheet() } catch (error) { status.textContent = error.message }
  }
  function update() {
    if (!form.checkValidity()) {
      status.textContent = 'Check the highlighted measurements.'
      return
    }
    try {
      const layout = frameLayout(tree, settings())
      const cut = cutSheet(layout)
      status.textContent =
        [cut.buy, ...cut.longer].join(' ') +
        ' ' +
        layout.base.edges.length +
        ' rim rails · ' +
        layout.base.edges.filter((e) => e.split).length +
        ' inline couplers · ' +
        ((2 * layout.topR) / 25.4).toFixed(2) +
        ' in slotted crown · ' +
        (layout.mast / 25.4).toFixed(2) +
        ' in mast cut · ' +
        2 * tree.strands +
        ' bungees (one at each end).'
    } catch (error) {
      status.textContent = error.message
    }
  }
  $('frame-open').onclick = () => {
    update()
    dialog.showModal()
  }
  $('frame-close').onclick = () => dialog.close()
  dialog.addEventListener('close', () => {
    if (!dialog.open) cancelExport?.()
  })
  form.oninput = () => {
    update()
    if (form.checkValidity()) {
      try {
        localStorage.setItem(
          'tree-frame-direct-wrap',
          JSON.stringify(settings())
        )
      } catch {}
      refreshPreview()
    }
  }
  async function generate(signal) {
    if (cancelExport) throw Error('A frame kit is already being generated.')
    if (!form.checkValidity()) throw Error('Check the hardware measurements.')
    signal?.throwIfAborted()
    const config = { ...tree }, measurements = settings()
    frameLayout(config, measurements)
    try {
      localStorage.setItem('tree-frame-direct-wrap', JSON.stringify(measurements))
    } catch {}
    const worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' })
    status.textContent = 'Generating printable parts and checking the mesh and bed dimensions…'
    form.querySelector('fieldset').disabled = true
    $('frame-generate').disabled = true
    try {
      const result = await new Promise((resolve, reject) => {
        cancelExport = () => reject(new DOMException('Frame generation cancelled.', 'AbortError'))
        signal?.addEventListener('abort', cancelExport, { once: true })
        worker.onerror = event => reject(Error('Frame generation failed. ' + event.message))
        worker.onmessage = ({ data }) => data.error ? reject(Error(data.error)) : resolve(data)
        const cancelThisJob = cancelExport
        capturePreview().then(({ screenshot, joints }) => {
          if (cancelExport !== cancelThisJob) return
          if (Object.keys(config).some(key => config[key] !== tree[key])) throw Error('Tree dimensions changed during capture. Export the updated tree.')
          worker.postMessage({ tree: config, hardware: measurements, screenshot, joints }, [screenshot.buffer, joints.buffer])
        }).catch(reject)
      })
      download(new Blob([result.zip], { type: 'application/zip' }), result.filename)
      status.textContent = 'Kit downloaded. CUT-SHEET.txt lists what to buy and cut. ASSEMBLY.txt has print quantities and assembly steps.'
      return result.filename
    } catch (error) {
      status.textContent = error.message
      throw error
    } finally {
      worker.terminate()
      signal?.removeEventListener('abort', cancelExport)
      cancelExport = null
      form.querySelector('fieldset').disabled = false
      $('frame-generate').disabled = false
    }
  }
  form.onsubmit = event => {
    event.preventDefault()
    generate().catch(error => { status.textContent = error.message })
  }
  return {
    settings, currentCutSheet, downloadCutSheet, generate,
    busy: () => Boolean(cancelExport),
    cancel: () => cancelExport?.(),
  }
}
