(() => {
  const dialog = document.getElementById('slice-modal');
  const planeSelect = dialog.querySelector('#plane-choice');
  const scanSelect = dialog.querySelector('#scan-choice');
  const detailCanvas = dialog.querySelector('canvas');
  const controls = document.getElementById('slice-control');

  // Calibrated display values, stored as uint8 in z, y, x order.
  // Axial slices run inferior to superior. Anterior is at the top of each slice.
  const width = 256, height = 256, depth = 80;
  const area = width * height;
  const scanTypes = [
    { name: 'Fixed · T1', file: 'fixed' },
    { name: 'Moving · T2', file: 'moving' },
    { name: 'ConvexAdam', file: 'convexadam' },
    { name: 'MIGS (ours)', file: 'migs' },
    { name: 'Ground truth', file: 'ground-truth' }
  ];
  const orientations = [
    { name: 'Axial', count: depth, rows: height, cols: width,
      offset: slice => slice * area, rowStep: width, columnStep: 1 },
    { name: 'Coronal', count: height, rows: depth, cols: width,
      offset: slice => (depth - 1) * area + slice * width, rowStep: -area, columnStep: 1 },
    { name: 'Sagittal', count: width, rows: depth, cols: height,
      offset: slice => (depth - 1) * area + slice, rowStep: -area, columnStep: width }
  ];

  async function loadVolume(scan) {
    if (scan.values) return;
    const response = await fetch(scan.url);
    if (!response.ok) throw new Error('Could not load ' + scan.name);
    let values = new Uint8Array(await response.arrayBuffer());
    // Some static hosts decompress gzipped files before returning them.
    if (values.length !== area * depth && values[0] === 31 && values[1] === 139) {
      const decompressed = new Blob([values]).stream().pipeThrough(new DecompressionStream('gzip'));
      values = new Uint8Array(await new Response(decompressed).arrayBuffer());
    }
    if (values.length !== area * depth) throw new Error('Unexpected volume size for ' + scan.name);
    // Use the same window for all T2 inputs, predictions, and the reference.
    for (let i = 0; i < values.length; i++) {
      values[i] = Math.min(255, Math.round(values[i] * 255 / scan.high));
    }
    scan.values = values;
  }

  function drawSlice(canvas, plane, scan) {
    if (canvas.width !== plane.cols) canvas.width = plane.cols;
    if (canvas.height !== plane.rows) canvas.height = plane.rows;
    const context = canvas.getContext('2d', { alpha: false });
    const frame = context.createImageData(plane.cols, plane.rows);
    const pixels = frame.data;
    let row = plane.offset(plane.slice - 1);
    let dest = 0;
    for (let y = 0; y < plane.rows; y++, row += plane.rowStep) {
      let source = row;
      for (let x = 0; x < plane.cols; x++, source += plane.columnStep) {
        const value = scan.values[source];
        pixels[dest++] = value;
        pixels[dest++] = value;
        pixels[dest++] = value;
        pixels[dest++] = 255;
      }
    }
    context.putImageData(frame, 0, 0);
  }

  function createControl(plane, id) {
    const bar = controls.content.firstElementChild.cloneNode(true);
    const range = bar.querySelector('input');
    range.id = id;
    range.max = plane.count;
    const label = bar.querySelector('label');
    label.textContent = plane.name;
    label.htmlFor = id;
    const previous = bar.querySelector('.previous');
    const next = bar.querySelector('.next');
    previous.setAttribute('aria-label', 'Previous ' + plane.name.toLowerCase() + ' slice');
    next.setAttribute('aria-label', 'Next ' + plane.name.toLowerCase() + ' slice');
    previous.addEventListener('click', () => setSlice(plane, plane.slice - 1));
    next.addEventListener('click', () => setSlice(plane, plane.slice + 1));
    range.addEventListener('input', () => setSlice(plane, range.valueAsNumber));
    return bar;
  }

  function syncControl(bar, plane) {
    const input = bar.querySelector('input');
    input.value = plane.slice;
    input.setAttribute('aria-valuetext', plane.slice + ' of ' + plane.count);
    input.style.setProperty('--progress', (plane.slice - 1) * 100 / (plane.count - 1) + '%');
    bar.querySelector('output').textContent = plane.slice + ' / ' + plane.count;
    bar.querySelector('.previous').disabled = plane.slice <= 1;
    bar.querySelector('.next').disabled = plane.slice >= plane.count;
  }

  function setSlice(plane, value) {
    plane.slice = Math.max(1, Math.min(plane.count, value));
    syncControl(plane.control, plane);
    plane.canvases.forEach((canvas, index) => {
      const scan = plane.scans[index];
      drawSlice(canvas, plane, scan);
      const title = scan.name + ', ' + plane.name + ' slice ' + plane.slice;
      canvas.parentElement.setAttribute('aria-label', 'Enlarge ' + title);
    });
    if (dialog.open && detailPlane === plane) drawDetail();
  }

  // One shared dialog. A plane object identifies both the experiment and the view.
  let detailPlanes, detailPlane;
  function drawDetail() {
    const plane = detailPlanes[planeSelect.selectedIndex];
    const scan = plane.scans[scanSelect.selectedIndex];
    const bar = dialog.querySelector('.detail-controls');
    if (detailPlane !== plane) {
      bar.replaceChildren(createControl(plane, 'detail-range'));
      detailPlane = plane;
    }
    syncControl(bar.firstElementChild, plane);
    drawSlice(detailCanvas, plane, scan);
    detailCanvas.setAttribute('aria-label', scan.name + ', ' + plane.name + ' slice ' + plane.slice);
  }

  function createRow(planes, index, id) {
    const plane = planes[index];
    const row = document.createElement('div');
    row.className = 'plane';
    plane.slice = plane.start;
    plane.control = createControl(plane, id);
    syncControl(plane.control, plane);
    const strip = document.createElement('div');
    strip.className = 'scans';
    plane.canvases = plane.scans.map((scan, scanIndex) => {
      const tile = document.createElement('button');
      tile.className = 'scan';
      tile.setAttribute('aria-haspopup', 'dialog');
      const name = document.createElement('span');
      name.textContent = scan.name;
      if (scan.file === 'migs') name.className = 'ours';
      const canvas = document.createElement('canvas');
      canvas.width = plane.cols;
      canvas.height = plane.rows;
      tile.append(name, canvas);
      tile.addEventListener('click', () => {
        detailPlanes = planes;
        planeSelect.selectedIndex = index;
        scanSelect.selectedIndex = scanIndex;
        drawDetail();
        dialog.showModal();
      });
      strip.append(tile);
      return canvas;
    });
    row.append(plane.control, strip);
    return row;
  }

  function initViewer(viewer) {
    const panel = viewer.querySelector('.planes');
    const reset = viewer.querySelector('.reset');
    const status = viewer.querySelector('[role=status]');
    const retry = viewer.querySelector('.retry');
    const revision = viewer.dataset.version ? '?v=' + viewer.dataset.version : '';
    const asset = name => viewer.dataset.source + '/' + name + revision;
    const starts = viewer.dataset.start.split(',').map(Number);
    const [t1High, t2High] = viewer.dataset.window.split(',').map(Number);
    const scans = scanTypes.map(scan => ({
      ...scan, url: asset(scan.file + '.bin.gz'),
      high: scan.file === 'fixed' ? t1High : t2High
    }));
    const planes = orientations.map((view, i) => ({ ...view, scans, start: starts[i] }));
    const resetSlices = () => planes.forEach(plane => setSlice(plane, plane.start));
    planes.forEach((plane, i) => panel.append(createRow(planes, i, viewer.id + '-range-' + i)));

    // Each experiment has a matching lightweight preview for slow connections.
    const preview = new Image();
    preview.onload = () => {
      if (!panel.disabled) return;
      let top = 0;
      for (const plane of planes) {
        plane.canvases.forEach((canvas, column) => {
          const context = canvas.getContext('2d', { alpha: false });
          context.drawImage(preview, column * width, top, plane.cols, plane.rows,
            0, 0, plane.cols, plane.rows);
        });
        top += plane.rows;
      }
    };

    async function loadViewer() {
      retry.hidden = true;
      status.textContent = 'Loading slices…';
      const results = await Promise.allSettled(scans.map(loadVolume));
      if (results.some(result => result.status === 'rejected')) {
        if (!window.DecompressionStream) {
          status.textContent = 'Use a newer browser to explore the full volume.';
        } else {
          status.textContent = 'Could not load all five volumes.';
          retry.hidden = false;
        }
        return;
      }
      resetSlices();
      panel.disabled = false;
      reset.disabled = false;
      status.textContent = '';
    }

    reset.addEventListener('click', resetSlices);
    retry.addEventListener('click', loadViewer);
    // Only download a volume set once its experiment is visible and near the viewport.
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      preview.src = asset('preview.webp');
      loadViewer();
    }, { rootMargin: '800px 0px' });
    observer.observe(viewer);
  }

  planeSelect.addEventListener('change', drawDetail);
  scanSelect.addEventListener('change', drawDetail);
  scanTypes.forEach(scan => scanSelect.add(new Option(scan.name)));
  orientations.forEach(plane => planeSelect.add(new Option(plane.name)));
  document.querySelectorAll('.viewer').forEach(initViewer);
})();
