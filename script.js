function formatDateForInput(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function toHuman(d) {
  return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'Asia/Kolkata' });
}

function pickDefaultDate() {
  const now = new Date();
  const istNow = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const hour = istNow.getHours();
  // If it's past midnight but before 2am, still consider "tonight" as same calendar day
  if (hour >= 0 && hour < 2) return istNow;
  // If it's already past midnight (00:00 next day) after 2am, assume next day for late night buses
  if (hour >= 2 && hour >= 0) {
    return istNow; // keep today; users can change
  }
  return istNow;
}

function buildRedbusLinks(from, to, dateStr) {
  // We attempt multiple likely URL shapes redBus accepts; first one usually works.
  const encodedFrom = encodeURIComponent(from);
  const encodedTo = encodeURIComponent(to);
  const links = [];

  // 1) Primary: bus-tickets/{from}-to-{to}?onward=<date>
  links.push(`https://www.redbus.in/bus-tickets/${from.toLowerCase().replace(/\s+/g,'-')}-to-${to.toLowerCase().replace(/\s+/g,'-')}?onward=${dateStr}`);

  // 2) Fallback: search with from/to names and date
  links.push(`https://www.redbus.in/search?fromCityName=${encodedFrom}&toCityName=${encodedTo}&onward=${dateStr}`);

  // 3) Fallback: online-booking route path
  links.push(`https://www.redbus.in/online-booking/${from.toLowerCase().replace(/\s+/g,'-')}-to-${to.toLowerCase().replace(/\s+/g,'-')}?onward=${dateStr}`);

  // 4) Google pre-search that reliably shows redBus top result for the date
  links.push(`https://www.google.com/search?q=${encodeURIComponent(`redbus ${from} to ${to} ${dateStr}`)}`);

  return links;
}

function persistForm() {
  const data = {
    from: document.getElementById('from').value.trim(),
    to: document.getElementById('to').value.trim(),
    date: document.getElementById('date').value,
    window: document.getElementById('window').value,
  };
  localStorage.setItem('trip', JSON.stringify(data));
}

function restoreForm() {
  const raw = localStorage.getItem('trip');
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    if (data.from) document.getElementById('from').value = data.from;
    if (data.to) document.getElementById('to').value = data.to;
    if (data.date) document.getElementById('date').value = data.date;
    if (data.window) document.getElementById('window').value = data.window;
  } catch {}
}

(function init() {
  const dateEl = document.getElementById('date');
  const def = pickDefaultDate();
  dateEl.value = formatDateForInput(def);
  dateEl.min = formatDateForInput(new Date());
  restoreForm();

  document.querySelectorAll('#trip-form input, #trip-form select').forEach(el => {
    el.addEventListener('change', persistForm);
  });

  document.getElementById('open-redbus').addEventListener('click', () => {
    const from = document.getElementById('from').value.trim();
    const to = document.getElementById('to').value.trim();
    const date = document.getElementById('date').value; // YYYY-MM-DD
    const win = document.getElementById('window').value;

    const links = buildRedbusLinks(from, to, date);

    // Try opening the first plausible redBus URL.
    const first = links[0];
    const tab = window.open(first, '_blank', 'noopener');

    // Show alternates for manual try if needed.
    const alt = document.getElementById('alt-links');
    const list = document.getElementById('alt-list');
    list.innerHTML = '';
    links.slice(1).forEach(url => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = url;
      li.appendChild(a);
      list.appendChild(li);
    });
    alt.hidden = false;

    // Guidance toast
    const msg = `Opened redBus for ${from} ? ${to} on ${toHuman(new Date(date))}. Set departure filter to ${win}.`;
    console.log(msg);
    alert(msg);
  });

  document.getElementById('copy-details').addEventListener('click', async () => {
    const from = document.getElementById('from').value.trim();
    const to = document.getElementById('to').value.trim();
    const date = document.getElementById('date').value; // YYYY-MM-DD
    const win = document.getElementById('window').value;
    const text = `Trip: ${from} ? ${to}\nDate: ${date}\nPreferred departure window: ${win}`;
    try {
      await navigator.clipboard.writeText(text);
      alert('Trip details copied to clipboard.');
    } catch {
      alert(text);
    }
  });
})();
