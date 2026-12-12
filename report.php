<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * AI Slide Flow — Teacher Analytics Dashboard.
 *
 * Provides two-tab reporting: Class Overview and Individual Student.
 * Requires manage capability. Loads report.js AMD module which renders
 * all charts and tables client-side from a single AJAX payload.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

require('../../config.php');

$id = required_param('id', PARAM_INT);

$cm     = get_coursemodule_from_id('productexplainer', $id, 0, false, MUST_EXIST);
$course = $DB->get_record('course', ['id' => $cm->course], '*', MUST_EXIST);
$pe     = $DB->get_record('productexplainer', ['id' => $cm->instance], '*', MUST_EXIST);

require_login($course, true, $cm);
$context = context_module::instance($cm->id);

// Require teacher / manager capability.
if (!has_capability('mod/productexplainer:manage', $context) && !has_capability('moodle/course:manageactivities', $context)) {
    throw new required_capability_exception($context, 'mod/productexplainer:manage', 'nopermissions', '');
}

$PAGE->set_url('/mod/productexplainer/report.php', ['id' => $id]);
$PAGE->set_title(format_string($pe->name) . ' - ' . get_string('viewreports', 'productexplainer'));
$PAGE->set_heading(format_string($course->fullname));
$PAGE->set_context($context);

$backurl = new moodle_url('/mod/productexplainer/view.php', ['id' => $id]);

// The report's chart and table labels; the report module loads them before it draws anything.
$strings = array_keys(array_filter(
    get_string_manager()->load_component_strings('mod_productexplainer', current_language()),
    fn($key) => strpos($key, 'rpt_') === 0,
    ARRAY_FILTER_USE_KEY
));
$PAGE->requires->js_call_amd('mod_productexplainer/report', 'init', [['cmid' => $cm->id, 'strings' => $strings]]);

echo $OUTPUT->header();
echo $OUTPUT->render_from_template('mod_productexplainer/report', [
    'title' => get_string('rpt_title', 'mod_productexplainer', format_string($pe->name)),
    'backurl' => $backurl->out(false),
]);
echo $OUTPUT->footer();
