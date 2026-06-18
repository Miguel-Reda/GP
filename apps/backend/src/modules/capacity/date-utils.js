function getDateKey(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function normalizeCapacityDate(value) {
  if (!value) {
    return '';
  }

  return getDateKey(new Date(value));
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

module.exports = {
  addDays,
  getDateKey,
  normalizeCapacityDate,
};
