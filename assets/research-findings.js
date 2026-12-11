(function () {
  const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
  const methods = [
    { key: 'baseline', label: '最近 7 天均值', color: CHART_COLORS.baseline },
    { key: 'mlp', label: '自训神经网络', color: CHART_COLORS.model },
    { key: 'seir', label: '当前 SEIR', color: '#df946d' },
  ];

  function bars(entries, axisMax) {
    const list = document.createElement('ul');
    list.className = 'findings-bars';
    for (const { label, value, color, lowest } of entries) {
      const item = document.createElement('li');
      item.className = 'findings-bar';
      const name = document.createElement('span');
      name.textContent = label;
      if (lowest) {
        const marker = document.createElement('small');
        marker.textContent = '最低';
        name.append(marker);
      }
      const number = document.createElement('strong');
      number.textContent = format.format(value);
      const track = document.createElement('span');
      track.className = 'findings-track';
      track.setAttribute('aria-hidden', 'true');
      const fill = document.createElement('i');
      fill.style.setProperty('--bar-width', `${100 * value / axisMax}%`);
      fill.style.setProperty('--bar-color', color);
      track.append(fill);
      item.append(name, number, track);
      list.append(item);
    }
    return list;
  }

  function rank(rows) {
    const actual = rows.map((row) => row.observed);
    const entries = methods.map((method) => ({
      ...method,
      value: CompareModels.score(actual, rows.map((row) => row[method.key])).mae,
    }));
    const minimum = Math.min(...entries.map((entry) => entry.value));
    return entries.map((entry) => ({ ...entry, lowest: entry.value === minimum }));
  }

  const allWeeks = MODEL_COMPARISON.flatMap((period) => period.rows);
  const periods = [...MODEL_COMPARISON, { label: '全部目标周', rows: allWeeks, overall: true }];
  const ranked = periods.map((period) => ({ ...period, entries: rank(period.rows) }));
  const axisMax = Math.max(...ranked.flatMap((period) => period.entries.map((entry) => entry.value)));
  const comparison = document.getElementById('findingsComparison');
  for (const { label, rows, overall, entries } of ranked) {
    const group = document.createElement('section');
    group.className = overall ? 'findings-group is-overall' : 'findings-group';
    const title = document.createElement('h3');
    title.textContent = label;
    const count = document.createElement('small');
    count.textContent = `${rows.length} 周`;
    title.append(count);
    group.append(title, bars(entries, axisMax));
    comparison.append(group);
  }
  const early = ranked.find((period) => period.id === 'early');
  const baseline = early.entries.find((entry) => entry.key === 'baseline').value;
  const neural = early.entries.find((entry) => entry.key === 'mlp').value;
  document.getElementById('findingsReduction').textContent = `${format.format(100 * (1 - neural / baseline))}%`;
  document.getElementById('findingsMetricValues').textContent = `${format.format(baseline)} → ${format.format(neural)} 例/日`;

  let trendChart;
  function showTrend() {
    if (trendChart) return;
    trendChart = echarts.init(document.getElementById('findingsTrend'), 'signal');
    const rows = [...early.rows].sort((a, b) => a.start.localeCompare(b.start));
    const starts = rows.map((row) => row.start);
    trendChart.setOption({
      animation: false,
      grid: { left: 5, right: 8, top: 8, bottom: 5, containLabel: true },
      tooltip: {
        trigger: 'axis', confine: true,
        valueFormatter: (value) => `${format.format(value)} 例/日`,
      },
      xAxis: {
        type: 'category', boundaryGap: false, data: starts,
        axisLabel: {
          fontSize: 10,
          interval: (index, date) => index === 0 || date.slice(5, 7) !== starts[index - 1].slice(5, 7),
          formatter: (date) => `${Number(date.slice(5, 7))} 月`,
        },
      },
      yAxis: {
        type: 'value', min: 0, splitNumber: 2,
        axisLabel: { fontSize: 10, formatter: (value) => format.format(value) },
      },
      series: methods.slice(0, 2).map(({ key, label, color }) => ({
        name: label, type: 'line',
        data: rows.map((row) => Math.abs(row[key] - row.observed)),
        symbolSize: 4, showSymbol: false,
        itemStyle: { color }, lineStyle: { color, width: 2, type: key === 'baseline' ? 'dashed' : 'solid' },
      })),
    });
  }

  function showFit() {
    if (location.hash !== '#findings') return;
    const target = document.getElementById('findingsFit');
    if (target.hasChildNodes()) return;
    const report = 0.3;
    const actual = CASES.filter((row) => row.date >= '2020-04-07' && row.date <= '2020-05-25')
      .map((row) => row.cases);
    const fitDays = 21;
    const { beta, seed } = EpiModel.fit(actual.slice(0, fitDays), report);
    const predicted = EpiModel.simulateFit(actual.length, beta, seed, report)
      .slice(1).map((row) => row.daily);
    const entries = [
      { label: '拟合期 MAE', value: CompareModels.score(actual.slice(0, fitDays), predicted.slice(0, fitDays)).mae, color: CHART_COLORS.model },
      { label: '后续期 MAE', value: CompareModels.score(actual.slice(fitDays), predicted.slice(fitDays)).mae, color: '#df946d' },
    ];
    target.append(bars(entries, Math.max(...entries.map((entry) => entry.value))));
  }
  function showFindings() {
    if (location.hash !== '#findings') return;
    showTrend();
    trendChart.resize();
    showFit();
  }
  window.addEventListener('hashchange', showFindings);
  window.addEventListener('resize', () => {
    if (location.hash === '#findings') trendChart?.resize();
  });
  showFindings();
})();
