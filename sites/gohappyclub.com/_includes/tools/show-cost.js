// The sums behind the trade show setup tool. No page code here, so tests/show-labor.test.mjs can check it.
var TIER = { S: 0, O: 1, D: 2 };
// The price band for an hour of the day, from a list like [[0, "O"], [8, "S"], [16.5, "O"]].
function band(list, hour) { return list.reduce(function (b, x) { return hour >= x[0] ? x[1] : b; }, "?"); }
// What one worker costs for a job. Null when an hour it covers has no published price.
function workerCost(crew, rates, day, start, hours) {
  if (!hours) return 0;
  var step = crew.step || 0.5, billed = Math.max(hours, crew.min || 0), base = crew.min || 0;
  billed = base + Math.ceil((billed - base) / step - 1e-9) * step;
  var sum = 0;
  for (var t = 0; t < billed; t += 0.5) {
    // Time past the real finish is billed at the band the job ended in.
    var rate = rates[TIER[band(crew[day], Math.min(start + Math.min(t, hours - 0.5), 23.5))]];
    if (rate === undefined) return null;
    sum += rate / 2;
  }
  return sum;
}
// Moving boxes: dollars per 100 pounds, with the smallest charge and rounding the show uses.
function boxCost(boxes, rate, pounds) {
  if (!pounds) return 0;
  var w = Math.max(pounds, boxes.min || 0);
  if (boxes.full) w = Math.ceil(w / 100) * 100;
  return rate * w / 100;
}
