function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

function sumQuoteItems(items) {
  return roundMoney(
    items.reduce(
      (sum, item) => sum + Number(item.unitPriceAmount || 0) * Number(item.availableQuantity || 0),
      0
    )
  );
}

module.exports = {
  roundMoney,
  sumQuoteItems,
};
