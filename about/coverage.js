const officialTotals = {
  'Ciutat Vella': 405,
  'Eixample': 1001,
  'Gràcia': 259,
  'Horta-Guinardó': 178,
  'Les Corts': 168,
  'Nou Barris': 162,
  'Sant Andreu': 154,
  'Sant Martí': 653,
  'Sants-Montjuïc': 341,
  'Sarrià-Sant Gervasi': 284,
};

function renderCoveragePie(container, registered, official) {
  const missing = Math.max(official - registered, 0);

  return Plotly.newPlot(container, [{
    values: [registered, missing],
    labels: ['Registrats', 'Falten'],
    type: 'pie',
    marker: { colors: ['#FFDF4F', 'lightgrey'] },
    textinfo: 'none',
  }], {
    showlegend: false,
    margin: { t: 0, b: 0, l: 0, r: 0 },
  }, {
    displayModeBar: false,
    responsive: true,
  });
}

async function loadCoverage() {
  const error = document.getElementById('coverage-error');
  const toggle = document.getElementById('coverage-toggle');
  const districts = document.getElementById('coverage-districts');
  const districtCharts = [];
  let districtsRendered = false;

  async function renderDistrictCharts() {
    if (districtsRendered || districtCharts.length === 0) {
      return;
    }

    await Promise.all(districtCharts.map(({ chart, registered, official }) =>
      renderCoveragePie(chart, registered, official)
    ));
    districtsRendered = true;
  }

  toggle.addEventListener('click', async () => {
    const expanded = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(expanded));
    districts.hidden = !expanded;

    if (expanded) {
      try {
        await renderDistrictCharts();
      } catch (err) {
        console.error('Error carregant els gràfics per districte:', err);
        error.textContent = 'No s\'han pogut carregar els gràfics per districte.';
        error.hidden = false;
      }
    }
  });

  try {
    const response = await fetch('../data/dades_birres.csv');
    if (!response.ok) {
      throw new Error(`No s'ha pogut carregar el CSV (${response.status})`);
    }

    const csv = Papa.parse(await response.text(), {
      header: true,
      skipEmptyLines: true,
    });
    const districtCounts = {};
    csv.data.forEach(row => {
      if (row.Districte) {
        districtCounts[row.Districte] = (districtCounts[row.Districte] || 0) + 1;
      }
    });

    const totalRegistered = Object.keys(officialTotals).reduce(
      (sum, district) => sum + (districtCounts[district] || 0),
      0
    );
    const totalOfficial = Object.values(officialTotals).reduce((sum, count) => sum + count, 0);
    document.getElementById('coverage-total-count').textContent =
      `${Math.round((totalRegistered / totalOfficial) * 100)}% · ${totalRegistered}/${totalOfficial}`;
    const totalChart = renderCoveragePie('coverage-total', totalRegistered, totalOfficial);

    Object.entries(officialTotals).forEach(([district, official]) => {
      const registered = districtCounts[district] || 0;
      const card = document.createElement('div');
      card.className = 'coverage-district';

      const chart = document.createElement('div');
      chart.className = 'coverage-district-chart';
      card.appendChild(chart);

      const title = document.createElement('h3');
      title.textContent = district;
      card.appendChild(title);

      const count = document.createElement('p');
      count.textContent = `${Math.round((registered / official) * 100)}% · ${registered}/${official}`;
      card.appendChild(count);

      districts.appendChild(card);
      districtCharts.push({ chart, registered, official });
    });

    await totalChart;
    if (toggle.getAttribute('aria-expanded') === 'true') {
      await renderDistrictCharts();
    }
  } catch (err) {
    console.error('Error carregant les dades de cobertura:', err);
    error.textContent = 'No s\'han pogut carregar les dades de cobertura.';
    error.hidden = false;
  }
}

loadCoverage();
