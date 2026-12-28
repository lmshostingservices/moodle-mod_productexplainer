// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle. If not, see <http://www.gnu.org/licenses/>.

/**
 * Teacher analytics report for AI Slide Flow.
 *
 * @module     mod_productexplainer/report
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
/* eslint-disable max-len -- long inline SVG and HTML template strings are kept verbatim. */
/* jshint ignore:start */
define('mod_productexplainer/report', [
    'core/ajax', 'core/str', 'core/templates', 'core/notification'
], function(Ajax, Str, Templates, Notification) {
    'use strict';

    var cfg = {};
    // Strings loaded by init() through core/str. Kept here because Moodle can replace M.str
    // with the page's own string list after this module has started.
    var loadedStrings = {};

    /**
     * A string from this plugin's language pack (loaded by init() through core/str).
     *
     * @param {string} key string identifier
     * @param {*} a placeholder value
     * @returns {string}
     */
    function lang(key, a) {
        var value = loadedStrings[key];
        if (typeof value !== 'string') {
            return '[[' + key + ',mod_productexplainer]]';
        }
        if (a === undefined || a === null) {
            return value;
        }
        if (typeof a !== 'object') {
            return value.replace(/\{\$a\}/g, function() {
                return String(a);
            });
        }
        Object.keys(a).forEach(function(name) {
            value = value.split('{$a->' + name + '}').join(String(a[name]));
        });
        return value;
    }

    // ── Utilities ────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} s
     */
    function esc(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    /**
     *
     * @param {*} secs
     */
    function fmtTime(secs) {
        if (!secs || secs < 1) {
 return '< 1s';
}
        var m = Math.floor(secs / 60),
s = secs % 60;
        return m > 0 ? (m + 'm ' + (s > 0 ? s + 's' : '')).trim() : s + 's';
    }
    /**
     *
     * @param {*} ts
     */
    function fmtDate(ts) {
        var d = new Date(ts * 1000);
        return d.toLocaleDateString();
    }
    /**
     *
     * @param {*} ts
     */
    function fmtDateTime(ts) {
        var d = new Date(ts * 1000);
        return d.toLocaleDateString() + ' ' + d.toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'});
    }
    /**
     *
     * @param {*} arr
     */
    function avg(arr) {
        if (!arr.length) {
 return 0;
}
        return Math.round(arr.reduce(function(a, b) {
 return a + b;
}, 0) / arr.length);
    }
    /**
     *
     * @param {*} v
     */
    function csvEsc(v) {
        v = String(v || '');
        if (v.indexOf(',') >= 0 || v.indexOf('"') >= 0 || v.indexOf('\n') >= 0) {
 return '"' + v.replace(/"/g, '""') + '"';
}
        return v;
    }

    // ── Rendering ────────────────────────────────────────────────────────────
    // The newest render asked for in each element, so that a slow render never replaces a newer one.
    var renderTokens = new WeakMap();

    /**
     * Render one of the plugin's templates into an element.
     *
     * @param {HTMLElement} el element whose contents are replaced
     * @param {string} name template name without the component
     * @param {object} context template context
     */
    function renderInto(el, name, context) {
        var token = (renderTokens.get(el) || 0) + 1;
        renderTokens.set(el, token);
        Templates.renderForPromise('mod_productexplainer/' + name, context).then(function(result) {
            if (renderTokens.get(el) === token) {
                Templates.replaceNodeContents(el, result.html, result.js);
            }
            return null;
        }).catch(Notification.exception);
    }

    /**
     * Show a short note instead of a chart.
     *
     * @param {HTMLElement} el element whose contents are replaced
     * @param {string} message the note
     */
    function showMessage(el, message) {
        renderInto(el, 'report_message', {message: message});
    }

    /**
     * CSS class of a score badge.
     *
     * @param {number} score score in percent
     * @returns {string}
     */
    function scoreClass(score) {
        // eslint-disable-next-line no-nested-ternary
        return score >= 80 ? 'pe-rpt-score--good' : score >= 60 ? 'pe-rpt-score--ok' : 'pe-rpt-score--low';
    }

    /**
     * Shorten a chart label.
     *
     * @param {*} text the label
     * @param {number} max longest length to keep
     * @returns {string}
     */
    function shorten(text, max) {
        text = String(text || '');
        return text.length > max ? text.slice(0, max - 1) + '\u2026' : text;
    }

    // ── Chart Helpers ────────────────────────────────────────────────────────
    /**
     * A text of a chart.
     *
     * @param {number} x position
     * @param {number} y position
     * @param {*} value the text
     * @param {string} anchor start, middle or end
     * @param {number} size font size
     * @param {string} fill colour
     * @param {number} [weight] font weight
     * @returns {object}
     */
    function chartText(x, y, value, anchor, size, fill, weight) {
        return {x: x, y: y, value: String(value), anchor: anchor, size: size, fill: fill, weight: weight || 400};
    }

    /**
     * Draw a chart.
     *
     * @param {HTMLElement} el element whose contents are replaced
     * @param {object} chart title, width, height and the shapes to draw
     */
    function drawChart(el, chart) {
        renderInto(el, 'report_chart', Object.assign({
            title: '', lines: [], rects: [], paths: [], circles: [], texts: [], hasnotes: false, hardest: '', easiest: ''
        }, chart));
    }

    /**
     * Horizontal grid lines with their values, and the base line.
     *
     * @param {object} box left, top, width and height of the plot area
     * @param {number} max highest value
     * @param {string} unit text after each value
     * @param {number} size font size of the values
     * @returns {{lines: Array, texts: Array}}
     */
    function chartGrid(box, max, unit, size) {
        var grid = {lines: [], texts: []};
        for (var i = 0; i <= 4; i++) {
            var y = box.top + box.height - (i / 4) * box.height;
            grid.lines.push({x1: box.left, y1: y, x2: box.left + box.width, y2: y, stroke: '#e5e7eb', width: 1});
            grid.texts.push(chartText(box.left - 6, y + 4, Math.round(max * i / 4) + unit, 'end', size, '#9ca3af'));
        }
        var base = box.top + box.height;
        grid.lines.push({x1: box.left, y1: base, x2: box.left + box.width, y2: base, stroke: '#d1d5db', width: 1.5});
        return grid;
    }

    /**
     *
     * @param {*} el
     * @param {*} labels
     * @param {*} values
     * @param {*} opts
     */
    function renderBarChart(el, labels, values, opts) {
        opts = opts || {};
        var unit = opts.unit || '';
        var max = opts.max || Math.max.apply(null, values.concat([1]));
        if (!values.length) {
            showMessage(el, lang('rpt_nodata'));
            return;
        }
        var box = {left: 44, top: 28, width: 576, height: 180};
        var gap = box.width / values.length;
        var barWidth = Math.min(opts.barmax || 52, Math.max(10, gap * 0.6));
        var grid = chartGrid(box, max, unit, 10);
        var rects = [];
        values.forEach(function(value, i) {
            value = value || 0;
            var height = Math.max(value > 0 ? 3 : 0, (value / max) * box.height);
            var x = box.left + gap * i + gap / 2 - barWidth / 2;
            var y = box.top + box.height - height;
            rects.push({
                x: x, y: y, width: barWidth, height: height, rx: 4, opacity: 0.88,
                fill: opts.colorFn ? opts.colorFn(value, i) : opts.color || '#3b82f6'
            });
            if (value > 0) {
                grid.texts.push(chartText(x + barWidth / 2, y - 5, value + unit, 'middle', 10, '#374151', 600));
            }
            grid.texts.push(chartText(x + barWidth / 2, box.top + box.height + 16, shorten(labels[i], 14), 'middle', 9, '#6b7280'));
        });
        drawChart(el, {title: opts.title || '', width: 640, height: 260, lines: grid.lines, rects: rects, texts: grid.texts});
    }

    /**
     *
     * @param {*} el
     * @param {*} labels
     * @param {*} values
     * @param {*} opts
     */
    function renderHorizBar(el, labels, values, opts) {
        opts = opts || {};
        var unit = opts.unit || '%';
        var max = opts.max || 100;
        if (!labels.length) {
            showMessage(el, lang('rpt_nodata'));
            return;
        }
        var left = 180;
        var top = 16;
        var rowHeight = 44;
        var barHeight = 24;
        var plotWidth = 392;
        var width = 640;
        var rects = [];
        var texts = [];
        labels.forEach(function(label, i) {
            var value = values[i] || 0;
            var bar = Math.max(0, (value / max) * plotWidth);
            var y = top + rowHeight * i + (rowHeight - barHeight) / 2;
            var middle = y + barHeight / 2 + 4;
            if (i % 2 === 0) {
                rects.push({x: 0, y: top + rowHeight * i, width: width, height: rowHeight, rx: 0, opacity: 1, fill: '#f9fafb'});
            }
            rects.push({x: left, y: y, width: plotWidth, height: barHeight, rx: 4, opacity: 1, fill: '#f3f4f6'});
            if (bar > 0) {
                rects.push({
                    x: left, y: y, width: bar, height: barHeight, rx: 4, opacity: 1,
                    fill: opts.colorFn ? opts.colorFn(value, max) : opts.color || '#8b5cf6'
                });
            }
            texts.push(chartText(left - 10, middle, shorten(label, 28), 'end', 11, '#374151'));
            texts.push(chartText(left + plotWidth + 8, middle, value + unit, 'start', 11, '#374151', 600));
        });
        drawChart(el, Object.assign({
            title: opts.title || '', width: width, height: top * 2 + labels.length * rowHeight, rects: rects, texts: texts
        }, opts.notes));
    }

    /**
     *
     * @param {*} el
     * @param {*} value
     * @param {*} max
     * @param {*} opts
     */
    function renderDonut(el, value, max, opts) {
        var share = max > 0 ? Math.min(1, value / max) : 0;
        var circumference = 2 * Math.PI * 54;
        renderInto(el, 'report_donut', {
            color: opts.color,
            circumference: circumference,
            offset: circumference * (1 - share),
            percent: Math.round(share * 100),
            label: opts.label,
            sub: opts.sub
        });
    }

    /**
     *
     * @param {*} el
     * @param {*} labels
     * @param {*} values
     * @param {*} opts
     */
    function renderLineChart(el, labels, values, opts) {
        opts = opts || {};
        var color = opts.color || '#3b82f6';
        if (values.length < 2) {
            showMessage(el, lang('rpt_needs2'));
            return;
        }
        var box = {left: 44, top: 24, width: 576, height: 136};
        var base = box.top + box.height;
        var max = Math.max.apply(null, values.concat([100]));
        var grid = chartGrid(box, max, '', 9);
        var points = values.map(function(value, i) {
            return {cx: box.left + (i / (values.length - 1)) * box.width, cy: base - (value / max) * box.height, fill: color};
        });
        var line = points.map(function(point) {
            return point.cx + ',' + point.cy;
        }).join(' L');
        points.forEach(function(point, i) {
            grid.texts.push(chartText(point.cx, point.cy - 9, values[i] + '%', 'middle', 10, '#374151', 600));
            grid.texts.push(chartText(point.cx, base + 16, shorten(labels[i], 10), 'middle', 9, '#6b7280'));
        });
        drawChart(el, {
            title: opts.title || '', width: 640, height: 200, lines: grid.lines, circles: points, texts: grid.texts,
            paths: [
                {
                    d: 'M' + box.left + ',' + base + ' L' + line + ' L' + (box.left + box.width) + ',' + base + ' Z',
                    fill: color, stroke: 'none', width: 0, opacity: 0.1
                },
                {d: 'M' + line, fill: 'none', stroke: color, width: 2.5, opacity: 1}
            ]
        });
    }

    // ── KPI Cards ────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} el
     * @param {*} attempts
     */
    function renderKPIs(el, attempts) {
        var total = attempts.length;
        var uniqueIds = [];
        attempts.forEach(function(a) {
 if (uniqueIds.indexOf(a.userid) < 0) {
 uniqueIds.push(a.userid);
}
});
        var avgScore = total ? avg(attempts.map(function(a) {
 return a.score;
})) : 0;
        var times = attempts.filter(function(a) {
 return a.timetaken > 0;
}).map(function(a) {
 return a.timetaken;
});
        var avgT = times.length ? avg(times) : 0;
        var passRate = total ? Math.round(attempts.filter(function(a) {
 return a.score >= 60;
}).length / total * 100) : 0;
        renderInto(el, 'report_kpis', {kpis: [
            {value: String(total), label: lang('rpt_totalattempts'), color: '#3b82f6'},
            {value: String(uniqueIds.length), label: lang('rpt_students'), color: '#8b5cf6'},
            // eslint-disable-next-line no-nested-ternary
            {value: avgScore + '%', label: lang('rpt_avgscore'), color: avgScore >= 80 ? '#22c55e' : avgScore >= 60 ? '#f59e0b' : '#ef4444'},
            {value: fmtTime(avgT), label: lang('rpt_avgcompletion'), color: '#10b981'},
            {value: passRate + '%', label: lang('rpt_passrate'), color: '#22c55e'}
        ]});
    }

    // ── CSV Download ─────────────────────────────────────────────────────────
    /**
     *
     * @param {*} filename
     * @param {*} rows
     */
    function downloadCsv(filename, rows) {
        var csv = rows.map(function(r) {
            return (Array.isArray(r) ? r : [r]).map(csvEsc).join(',');
        }).join('\r\n');
        var blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        // eslint-disable-next-line max-statements-per-line
        a.href = url; a.download = filename; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(function() {
 document.body.removeChild(a); URL.revokeObjectURL(url);
}, 1000);
    }

    // ── Class Report ─────────────────────────────────────────────────────────
    /**
     *
     * @param {*} data
     */
    function renderClassReport(data) {
        var attempts = data.attempts || [];

        // KPI cards
        var kpisEl = document.getElementById('pe-rpt-kpis');
        if (kpisEl) {
 renderKPIs(kpisEl, attempts);
}

        // Score distribution (per-bar colour)
        var distEl = document.getElementById('pe-rpt-score-dist');
        if (distEl) {
            var bands = ['0\u201339%', '40\u201359%', '60\u201379%', '80\u201399%', '100%'];
            var counts = [0, 0, 0, 0, 0];
            attempts.forEach(function(a) {
                var s = a.score;
                if (s < 40) {
 counts[0]++;
} else if (s < 60) {
 counts[1]++;
} else if (s < 80) {
 counts[2]++;
} else if (s < 100) {
 counts[3]++;
} else {
 counts[4]++;
}
            });
            var dColors = ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#3b82f6'];
            renderBarChart(distEl, bands, counts, {
                title: lang('rpt_scoredist'),
                barmax: 70,
                colorFn: function(value, i) {
                    return dColors[i];
                }
            });
        }

        // Avg score donut
        var donutEl = document.getElementById('pe-rpt-avg-donut');
        if (donutEl && attempts.length) {
            var avgS = avg(attempts.map(function(a) {
 return a.score;
}));
            // eslint-disable-next-line no-nested-ternary
            var dc = avgS >= 80 ? '#22c55e' : avgS >= 60 ? '#f59e0b' : '#ef4444';
            renderDonut(donutEl, avgS, 100, {color: dc, label: lang('rpt_classavg'), sub: lang('rpt_nattempts', attempts.length)});
        }

        // All-attempts score trend
        var timelineEl = document.getElementById('pe-rpt-timeline');
        if (timelineEl) {
            var sorted = attempts.slice().sort(function(a, b) {
 return a.timecreated - b.timecreated;
});
            if (sorted.length >= 2) {
                renderLineChart(timelineEl, sorted.map(function(a, i) {
 return '#' + (i + 1);
}), sorted.map(function(a) {
 return a.score;
}), {title: lang('rpt_trendall'), color: '#8b5cf6'});
            } else {
                showMessage(timelineEl, lang('rpt_needs2'));
            }
        }

        // Question difficulty
        var qdEl = document.getElementById('pe-rpt-q-difficulty');
        if (qdEl) {
            var qMap = {};
            attempts.forEach(function(a) {
                (a.answers || []).forEach(function(ans) {
                    var k = ans.qidx;
                    if (!qMap[k]) {
 qMap[k] = {qtext: ans.qtext, total: 0, correct: 0};
}
                    qMap[k].total++;
                    if (ans.iscorrect) {
 qMap[k].correct++;
}
                });
            });
            var qKeys = Object.keys(qMap).sort(function(a, b) {
 return +a - +b;
});
            if (qKeys.length) {
                var qLabels = qKeys.map(function(k, i) {
                    var txt = qMap[k].qtext || lang('rpt_qnum', i + 1);
                    return txt.length > 42 ? txt.slice(0, 41) + '\u2026' : txt;
                });
                var qVals = qKeys.map(function(k) {
                    var m = qMap[k]; return m.total ? Math.round(m.correct / m.total * 100) : 0;
                });
                var minPct = Math.min.apply(null, qVals);
                var maxPct = Math.max.apply(null, qVals);
                renderHorizBar(qdEl, qLabels, qVals, {
                    title: lang('rpt_qdifficulty'),
                    unit: '%', max: 100,
                    colorFn: function(v) {
                        // eslint-disable-next-line no-nested-ternary
                        return v >= 80 ? '#22c55e' : v >= 60 ? '#f59e0b' : '#ef4444';
                    },
                    notes: {
                        hasnotes: true,
                        hardest: lang('rpt_hardest', {q: esc(qLabels[qVals.indexOf(minPct)]), pct: minPct}),
                        easiest: lang('rpt_easiest', {q: esc(qLabels[qVals.indexOf(maxPct)]), pct: maxPct})
                    }
                });
            } else {
                showMessage(qdEl, lang('rpt_noqdata'));
            }
        }

        // Average time per slide
        var stEl = document.getElementById('pe-rpt-avg-slide-time');
        if (stEl) {
            var slideMap = {};
            attempts.forEach(function(a) {
                (a.slidetimes || []).forEach(function(st) {
                    var k = st.slideidx;
                    if (!slideMap[k]) {
 slideMap[k] = {title: st.slidetitle || lang('rpt_slidenum', k + 1), times: []};
}
                    if (st.timesecs > 0) {
 slideMap[k].times.push(st.timesecs);
}
                });
            });
            var sKeys = Object.keys(slideMap).sort(function(a, b) {
 return +a - +b;
});
            if (sKeys.length) {
                var sLabels = sKeys.map(function(k) {
 var t = slideMap[k].title; return t.length > 16 ? t.slice(0, 15) + '\u2026' : t;
});
                var sVals = sKeys.map(function(k) {
 var arr = slideMap[k].times; return arr.length ? Math.round(arr.reduce(function(a, b) {
 return a + b;
}) / arr.length) : 0;
});
                renderBarChart(stEl, sLabels, sVals, {title: lang('rpt_avgslidetime'), unit: 's', color: '#10b981'});
            } else {
                showMessage(stEl, lang('rpt_noslidetimes'));
            }
        }

        // Student leaderboard
        var tableEl = document.getElementById('pe-rpt-student-table');
        if (tableEl) {
            var byUser = {};
            attempts.forEach(function(a) {
                if (!byUser[a.userid]) {
 byUser[a.userid] = {firstname: a.firstname, lastname: a.lastname, scores: [], times: []};
}
                byUser[a.userid].scores.push(a.score);
                if (a.timetaken > 0) {
 byUser[a.userid].times.push(a.timetaken);
}
            });
            var rows = Object.keys(byUser).map(function(uid) {
                var u = byUser[uid];
                return {name: u.firstname + ' ' + u.lastname, n: u.scores.length, best: Math.max.apply(null, u.scores), avgSc: avg(u.scores), avgTm: u.times.length ? avg(u.times) : 0};
            }).sort(function(a, b) {
 return b.best - a.best;
});
            renderInto(tableEl, 'report_leaderboard', {rows: rows.map(function(row, i) {
                return {
                    rank: i < 3 ? i + 1 : 0,
                    name: row.name,
                    attempts: row.n,
                    scoreclass: scoreClass(row.best),
                    best: row.best,
                    average: row.avgSc,
                    time: fmtTime(row.avgTm)
                };
            })});
        }

        // Class CSV export
        var exportBtn = document.getElementById('pe-rpt-export-class');
        if (exportBtn) {
            exportBtn.addEventListener('click', function() {
                var csvRows = [[lang('rpt_student'), lang('rpt_date'), lang('rpt_csvscore'), lang('rpt_csvtime'), lang('rpt_route'), lang('rpt_slides'), lang('rpt_questions')]];
                attempts.forEach(function(a) {
                    csvRows.push([a.firstname + ' ' + a.lastname, fmtDateTime(a.timecreated), a.score, a.timetaken, a.route, a.slidecount, a.questioncount]);
                });
                downloadCsv('class_report.csv', csvRows);
            });
        }
    }

    // ── Student Report ────────────────────────────────────────────────────────
    /**
     *
     * @param {*} data
     * @param {*} userid
     */
    function renderStudentReport(data, userid) {
        var all = data.attempts || [];
        var mine = all.filter(function(a) {
 return a.userid === userid;
}).sort(function(a, b) {
 return a.timecreated - b.timecreated;
});

        // Show all chart cards
        ['pe-rpt-score-trend', 'pe-rpt-student-slide-times', 'pe-rpt-qa-detail', 'pe-rpt-attempts-table'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) {
 el.style.display = '';
}
        });
        var exportRow = document.getElementById('pe-rpt-student-export-row');
        if (exportRow) {
 exportRow.style.display = '';
}

        var detailEl = document.getElementById('pe-rpt-student-detail');
        if (!mine.length) {
            if (detailEl) {
 showMessage(detailEl, lang('rpt_noattemptsstudent'));
}
            return;
        }
        if (detailEl) {
 renderTokens.set(detailEl, (renderTokens.get(detailEl) || 0) + 1);
 detailEl.replaceChildren();
}

        var latest = mine[mine.length - 1];

        // Score trend
        var trendEl = document.getElementById('pe-rpt-score-trend');
        if (trendEl) {
            renderLineChart(trendEl,
                mine.map(function(a) {
 return fmtDate(a.timecreated);
}),
                mine.map(function(a) {
 return a.score;
}),
                {title: lang('rpt_trendstudent'), color: '#3b82f6'});
        }

        // Slide times — latest attempt
        var stEl = document.getElementById('pe-rpt-student-slide-times');
        if (stEl) {
            var sts = latest.slidetimes || [];
            if (sts.length) {
                var stLabels = sts.map(function(s) {
 var t = s.slidetitle || lang('rpt_slidenum', s.slideidx + 1); return t.length > 34 ? t.slice(0, 33) + '\u2026' : t;
});
                var stVals = sts.map(function(s) {
 return s.timesecs || 0;
});
                renderHorizBar(stEl, stLabels, stVals, {
                    title: lang('rpt_slidetimelatest'),
                    unit: 's',
                    max: Math.max.apply(null, stVals.concat([30])),
                    colorFn: function(v) {
 // eslint-disable-next-line no-nested-ternary
 return v < 10 ? '#f59e0b' : v < 60 ? '#3b82f6' : '#8b5cf6';
}
                });
            } else {
                showMessage(stEl, lang('rpt_noslidetimesold'));
            }
        }

        // Q&A breakdown — latest attempt
        var qaEl = document.getElementById('pe-rpt-qa-detail');
        if (qaEl) {
            var answers = latest.answers || [];
            if (answers.length) {
                var correct = answers.filter(function(a) {
 return a.iscorrect;
}).length;
                var letters = ['A', 'B', 'C', 'D'];
                renderInto(qaEl, 'report_answers', {
                    title: lang('rpt_qalatest', {score: latest.score, correct: correct, total: answers.length}),
                    answers: answers.map(function(a, i) {
                        var chosen = letters[a.selectedidx] || '?';
                        return {
                            result: a.iscorrect ? 'correct' : 'incorrect',
                            mark: a.iscorrect ? '\u2713' : '\u2717',
                            question: lang('rpt_qnum', i + 1) + ': ' + (a.qtext || ''),
                            answer: a.iscorrect ? lang('rpt_answeredcorrect', chosen)
                                : lang('rpt_answeredwrong', {chosen: chosen, correct: letters[a.correctidx] || '?'})
                        };
                    })
                });
            } else {
                showMessage(qaEl, lang('rpt_noqadetail'));
            }
        }

        // All attempts table
        var attEl = document.getElementById('pe-rpt-attempts-table');
        if (attEl) {
            renderInto(attEl, 'report_attempts', {
                title: lang('rpt_allattempts', mine.length),
                rows: mine.slice().reverse().map(function(a, i) {
                    return {
                        num: mine.length - i,
                        date: fmtDateTime(a.timecreated),
                        scoreclass: scoreClass(a.score),
                        score: a.score,
                        time: fmtTime(a.timetaken),
                        route: a.route || ''
                    };
                })
            });
        }

        // Student CSV export
        var exportBtn = document.getElementById('pe-rpt-export-student');
        if (exportBtn) {
            exportBtn.onclick = null;
            exportBtn.addEventListener('click', function() {
                var csvRows = [[lang('rpt_date'), lang('rpt_csvscore'), lang('rpt_csvtime'), lang('rpt_route'), lang('rpt_slides'), lang('rpt_questions')]];
                mine.forEach(function(a) {
                    csvRows.push([fmtDateTime(a.timecreated), a.score, a.timetaken, a.route, a.slidecount, a.questioncount]);
                    if ((a.slidetimes || []).length) {
                        csvRows.push(['--- ' + lang('rpt_csvslidetimes') + ' ---', '', '', '', '', '']);
                        a.slidetimes.forEach(function(st) {
 csvRows.push(['', st.slidetitle || ('Slide ' + (st.slideidx + 1)), st.timesecs + 's', '', '', '']);
});
                    }
                    if ((a.answers || []).length) {
                        csvRows.push(['--- ' + lang('rpt_csvqa') + ' ---', '', '', '', '', '']);
                        a.answers.forEach(function(ans) {
 csvRows.push(['', ans.qtext || '', ans.iscorrect ? lang('rpt_correct') : lang('rpt_incorrect'), '', '', '']);
});
                    }
                });
                var name = mine[0] ? (mine[0].firstname + '_' + mine[0].lastname).replace(/\s+/g, '_') : 'student';
                downloadCsv('student_report_' + name + '.csv', csvRows);
            });
        }
    }

    // ── AJAX ─────────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} handler
     */
    function fetchData(handler) {
        Ajax.call([{
            methodname: 'mod_productexplainer_get_report_data',
            args: {cmid: parseInt(cfg.cmid, 10), data: '{}'},
        }])[0].then(function(response) {
            var data;
            try {
                data = JSON.parse(response.json);
            } catch (e) {
                handler(e.message);
                return null;
            }
            handler(null, data);
            return null;
        }).catch(function(ex) {
            handler((ex && ex.message) || lang('rpt_unknownerror'));
        });
    }

    // ── Tabs ─────────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} data
     */
    function bindTabs(data) {
        var tabs = document.querySelectorAll('.pe-rpt-tab');
        for (var i = 0; i < tabs.length; i++) {
            (function(tab) {
                tab.addEventListener('click', function() {
                    var target = tab.getAttribute('data-tab');
                    for (var j = 0; j < tabs.length; j++) {
 tabs[j].classList.remove('pe-rpt-tab--active');
}
                    var panels = document.querySelectorAll('.pe-rpt-panel');
                    for (var k = 0; k < panels.length; k++) {
 panels[k].classList.add('pe-rpt-panel--hidden');
}
                    tab.classList.add('pe-rpt-tab--active');
                    var panel = document.getElementById('pe-rpt-panel-' + target);
                    if (panel) {
 panel.classList.remove('pe-rpt-panel--hidden');
}
                });
            })(tabs[i]);
        }

        // Student selector
        var sel = document.getElementById('pe-rpt-student-sel');
        if (sel) {
            var users = {};
            (data.attempts || []).forEach(function(a) {
                if (!users[a.userid]) {
 users[a.userid] = {firstname: a.firstname, lastname: a.lastname};
}
            });
            var sortedIds = Object.keys(users).sort(function(a, b) {
                return (users[a].lastname + users[a].firstname).localeCompare(users[b].lastname + users[b].firstname);
            });
            sel.replaceChildren(new Option(lang('rpt_selectstudentopt'), ''));
            sortedIds.forEach(function(uid) {
                sel.add(new Option(users[uid].firstname + ' ' + users[uid].lastname, uid));
            });
            sel.addEventListener('change', function() {
                var uid = parseInt(sel.value, 10);
                if (!uid) {
                    var detailEl = document.getElementById('pe-rpt-student-detail');
                    if (detailEl) {
 showMessage(detailEl, lang('rpt_selectstudenthint'));
}
                    ['pe-rpt-score-trend', 'pe-rpt-student-slide-times', 'pe-rpt-qa-detail', 'pe-rpt-attempts-table', 'pe-rpt-student-export-row'].forEach(function(id) {
                        var el = document.getElementById(id); if (el) {
 el.style.display = 'none';
}
                    });
                    return;
                }
                renderStudentReport(data, uid);
            });
        }
    }

    // ── Init ─────────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} config
     */
    function init(config) {
        cfg = config || {};
        var loadingEl = document.getElementById('pe-rpt-loading');
        var contentEl = document.getElementById('pe-rpt-content');

        var names = cfg.strings || [];
        var keys = names.map(function(key) {
            return {key: key, component: 'mod_productexplainer'};
        });
        Str.get_strings(keys).then(function(values) {
            names.forEach(function(key, i) {
                loadedStrings[key] = values[i];
            });
            loadReport(loadingEl, contentEl);
            return null;
        }).catch(function() {
            loadReport(loadingEl, contentEl);
        });
    }

    /**
     * Fetch the attempts and draw the report.
     *
     * @param {HTMLElement} loadingEl loading message
     * @param {HTMLElement} contentEl report body
     */
    function loadReport(loadingEl, contentEl) {
        fetchData(function(err, data) {
            if (err || !data || !data.success) {
                if (loadingEl) {
 var note = document.createElement('p');
 note.className = 'pe-rpt-error';
 note.textContent = lang('rpt_loaderror', err || (data && data.error) || lang('rpt_unknownerror'));
 loadingEl.replaceChildren(note);
}
                return;
            }
            if (loadingEl) {
 loadingEl.style.display = 'none';
}
            if (contentEl) {
 contentEl.style.display = '';
}

            renderClassReport(data);
            bindTabs(data);

            // Auto-select first student alphabetically
            var sel = document.getElementById('pe-rpt-student-sel');
            if (sel && sel.options.length > 1) {
                sel.selectedIndex = 1;
                var uid = parseInt(sel.options[1].value, 10);
                if (uid) {
 renderStudentReport(data, uid);
}
            }
        });
    }

    return {init: init};
});
/* jshint ignore:end */
