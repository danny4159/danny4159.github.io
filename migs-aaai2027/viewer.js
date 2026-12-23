(() => {
  const viewer = document.getElementById('viewer');
  const panel = viewer.querySelector('.planes');
  const reset = viewer.querySelector('.reset');
  const status = viewer.querySelector('[role=status]');
  const retry = viewer.querySelector('.retry');
  const dialog = document.getElementById('slice-modal');
  const planeSelect = dialog.querySelector('#plane-choice');
  const scanSelect = dialog.querySelector('#scan-choice');
  const detailCanvas = dialog.querySelector('canvas');
  const controls = document.getElementById('slice-control');

  // Calibrated display values, stored as uint8 in z, y, x order.
  // Axial slices run inferior to superior. Anterior is at the top of each slice.
  const width = 256, height = 256, depth = 80;
  const area = width * height;
  const scans = [
    { name: 'Fixed · T1', file: 'fixed' },
    { name: 'Moving · T2', file: 'moving' },
    { name: 'ConvexAdam', file: 'convexadam' },
    { name: 'MIGS (ours)', file: 'migs' },
    { name: 'Ground truth', file: 'ground-truth' }
  ];
  const planes = [
    { name: 'Axial', count: depth, start: 56, rows: height, cols: width,
      offset: slice => slice * area, rowStep: width, columnStep: 1 },
    { name: 'Coronal', count: height, start: 131, rows: depth, cols: width,
      offset: slice => (depth - 1) * area + slice * width, rowStep: -area, columnStep: 1 },
    { name: 'Sagittal', count: width, start: 128, rows: depth, cols: height,
      offset: slice => (depth - 1) * area + slice, rowStep: -area, columnStep: width }
  ];

  async function loadVolume(scan) {
    if (scan.values) return;
    const response = await fetch('ixi/' + scan.file + '.bin.gz');
    if (!response.ok) throw new Error('Could not load ' + scan.name);
    let values = new Uint8Array(await response.arrayBuffer());
    // Some static hosts decompress gzipped files before returning them.
    if (values.length !== area * depth && values[0] === 31 && values[1] === 139) {
      const decompressed = new Blob([values]).stream().pipeThrough(new DecompressionStream('gzip'));
      values = new Uint8Array(await new Response(decompressed).arrayBuffer());
    }
    if (values.length !== area * depth) throw new Error('Unexpected volume size for ' + scan.name);
    // Use the same window for all T2 inputs, predictions, and the reference.
    const high = scan.file === 'fixed' ? 150 : 216;
    for (let i = 0; i < values.length; i++) {
      values[i] = Math.min(255, Math.round(values[i] * 255 / high));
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
      const scan = scans[index];
      drawSlice(canvas, plane, scan);
      const title = scan.name + ', ' + plane.name + ' slice ' + plane.slice;
      canvas.parentElement.setAttribute('aria-label', 'Enlarge ' + title);
    });
    if (dialog.open) drawDetail();
  }

  function drawDetail() {
    const plane = planes[planeSelect.selectedIndex];
    const scan = scans[scanSelect.selectedIndex];
    const bar = dialog.querySelector('.detail-controls');
    if (bar.dataset.plane !== plane.name) {
      bar.replaceChildren(createControl(plane, 'detail-range'));
      bar.dataset.plane = plane.name;
    }
    syncControl(bar.firstElementChild, plane);
    drawSlice(detailCanvas, plane, scan);
    detailCanvas.setAttribute('aria-label', scan.name + ', ' + plane.name + ' slice ' + plane.slice);
  }

  function createRow(plane, index) {
    const row = document.createElement('div');
    row.className = 'plane';
    plane.slice = plane.start;
    plane.control = createControl(plane, 'range-' + index);
    syncControl(plane.control, plane);
    const strip = document.createElement('div');
    strip.className = 'scans';
    plane.canvases = scans.map((scan, scanIndex) => {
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
        planeSelect.selectedIndex = index;
        scanSelect.selectedIndex = scanIndex;
        drawDetail();
        dialog.showModal();
      });
      strip.append(tile);
      return canvas;
    });
    row.append(plane.control, strip);
    panel.append(row);
  }

  // Reserve the final layout and preview the starting slices during the download.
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
    planes.forEach(plane => setSlice(plane, plane.start));
    panel.disabled = false;
    reset.disabled = false;
    status.textContent = '';
  }

  planeSelect.addEventListener('change', drawDetail);
  scanSelect.addEventListener('change', drawDetail);
  reset.addEventListener('click', () => planes.forEach(plane => setSlice(plane, plane.start)));
  retry.addEventListener('click', loadViewer);
  scans.forEach(scan => scanSelect.add(new Option(scan.name)));
  planes.forEach(plane => planeSelect.add(new Option(plane.name)));
  planes.forEach(createRow);

  // Keep the five volumes off the page's critical loading path.
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    preview.src = 'ixi/preview.webp';
    loadViewer();
  }, { rootMargin: '800px 0px' });
  observer.observe(viewer);
})();
