function roundMoney(value) {
  return Math.round(Number(value || 0) * 100) / 100;
}

function getDateKey(date, timeZone = 'Africa/Cairo') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function addDaysToDateKey(dateKey, days) {
  const date = new Date(`${dateKey}T12:00:00.000Z`);
  return getDateKey(addDays(date, days), 'UTC');
}

function getDayOfWeek(dateKey) {
  return new Date(`${dateKey}T12:00:00.000Z`).getUTCDay();
}

module.exports = {
  addDays,
  addDaysToDateKey,
  getDateKey,
  getDayOfWeek,
  roundMoney,
};
