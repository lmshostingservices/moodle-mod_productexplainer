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
 * Product Explainer - View page.
 *
 * @package    mod_productexplainer
 * @copyright  2026 AI Grader
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

require('../../config.php');

$id       = required_param('id', PARAM_INT);
$editmode = optional_param('edit', 0, PARAM_INT);

$cm = get_coursemodule_from_id('productexplainer', $id, 0, false, MUST_EXIST);
$course = $DB->get_record('course', ['id' => $cm->course], '*', MUST_EXIST);
$pe = $DB->get_record('productexplainer', ['id' => $cm->instance], '*', MUST_EXIST);
global $USER, $SITE;

require_login($course, true, $cm);
$context = context_module::instance($cm->id);
// Only enforce view capability if it is registered in the Moodle DB.
// If the capability record is missing (plugin installed before access.php
// was processed / upgrade not yet run), get_capability_info() returns null
// and we skip the hard block rather than locking out all users including admin.
if (get_capability_info('mod/productexplainer:view')) {
    require_capability('mod/productexplainer:view', $context);
}

// Log the view and mark the "view" completion condition.
require_once($CFG->libdir . '/completionlib.php');
$event = \mod_productexplainer\event\course_module_viewed::create([
    'objectid' => $pe->id,
    'context'  => $context,
]);
$event->add_record_snapshot('course', $course);
$event->add_record_snapshot('productexplainer', $pe);
$event->trigger();
$completion = new completion_info($course);
$completion->set_module_viewed($cm);

$PAGE->set_url('/mod/productexplainer/view.php', ['id' => $id]);
$PAGE->set_title(format_string($pe->name));
$PAGE->set_heading(format_string($course->fullname));
$PAGE->set_context($context);

// Determine if we have generated content (manifest is locked).
$hasmanifest = false;
$manifestdata = null;
if (!empty($pe->manifestjson)) {
    $raw = $pe->manifestjson;
    // Support gz: prefix compression (same as contentcreator).
    if (strncmp($raw, 'gz:', 3) === 0) {
        $raw = gzdecode(base64_decode(substr($raw, 3)));
    }
    $decoded = json_decode($raw, true);
    if (is_array($decoded) && !empty($decoded['slides'])) {
        $hasmanifest = true;
        $manifestdata = $decoded;
    }
}

$canmanage = has_capability('mod/productexplainer:manage', $context)
    || has_capability('moodle/course:manageactivities', $context);

$buildermode = $canmanage && (!$hasmanifest || $editmode);

// Get credentials via local_aiconfig or fallback to plugin settings.
$aiconfiglib = $CFG->dirroot . '/local/aiconfig/lib.php';
if (file_exists($aiconfiglib)) {
    require_once($aiconfiglib);
}
if (function_exists('local_aiconfig_get_siteid')) {
    $siteid = local_aiconfig_get_siteid('mod_productexplainer');
} else {
    $siteid = get_config('local_aiconfig', 'siteid') ?: get_config('mod_productexplainer', 'siteid') ?: '';
}
if (function_exists('local_aiconfig_get_apikey')) {
    $apikey = local_aiconfig_get_apikey('mod_productexplainer');
} else {
    $apikey = get_config('local_aiconfig', 'apikey') ?: get_config('mod_productexplainer', 'apikey') ?: '';
}

$verstr = get_config('mod_productexplainer', 'version');
$PAGE->requires->css(new moodle_url('/mod/productexplainer/styles.css', ['ver' => $verstr]));

// Pass manifest to JS (URL-encoded to avoid escaping issues).
$manifestforjs = '';
if ($hasmanifest && $manifestdata) {
    $manifestforjs = rawurlencode(json_encode($manifestdata));
}

$PAGE->requires->js_call_amd('mod_productexplainer/player', 'init', [[
    'cmid'                 => $cm->id,
    'instanceId'           => $cm->instance,
    'builderMode'          => $buildermode,
    'hasManifest'          => $hasmanifest,
    'manifest'             => $manifestforjs,
    'siteId'               => $siteid,
    'apiKey'               => $apikey,
    'enableVoiceover'      => (bool)(int)$pe->enablevoiceover,
    'voiceLanguage'        => $pe->voicelanguage ?: 'en-AU',
    'voiceStyle'           => $pe->voicestyle ?: 'Zephyr',
    'requireVoiceover'     => (bool)(int)$pe->requirevoiceover,
    'accentColor'          => $pe->accentcolor ?? '#3b82f6',
    'slideTransition'      => $pe->slidetransition ?? 'slide',
    'completionQuiz'       => (bool)(int)($pe->completionquiz ?? 0),
    'completionQuizPct'    => (int)($pe->completionquizpercent ?? 100),
    'enableCertificate'    => (bool)(int)($pe->enablecertificate ?? 0),
    'cpdPoints'            => (int)($pe->cpdpoints ?? 0),
    'certificatePdf'       => (bool)(int)($pe->certificatepdf ?? 1),
    'studentName'          => fullname($USER),
    'activityName'         => format_string($pe->name),
    'siteName'             => format_string($SITE->fullname),
    'siteLogoUrl'          => (function () use ($OUTPUT, $pe) {
        // Teacher-configured logo takes priority.
        if (!empty($pe->certificatelogourl)) {
            return clean_param($pe->certificatelogourl, PARAM_URL);
        }
        // Fall back to Moodle theme logo.
        try {
            $u = $OUTPUT->get_compact_logo_url(0, 80);
            if ($u) {
                return $u->out(false);
            }
            $u = $OUTPUT->get_logo_url(0, 80);
            if ($u) {
                return $u->out(false);
            }
            // phpcs:ignore Generic.CodeAnalysis.EmptyStatement.DetectedCatch
        } catch (Exception $e) {
            // Ignore: no logo is available, so return an empty URL.
        }
        return '';
    })(),
    'canManage'            => $canmanage,
    'sesskey'              => sesskey(),
    'ajaxUrl'              => (new moodle_url('/mod/productexplainer/ajax.php'))->out(false),
    // Bring your own AI: which work runs on the site's own AI, so the editor shows no credit prices for it.
    'ownAi'                => \mod_productexplainer\byok::state(),
]]);

echo $OUTPUT->header();

// Container that AMD player.js will fill.
echo '<div id="pe-app" class="pe-app" data-cmid="' . $cm->id . '">';
echo '<div id="pe-loading" class="pe-loading"><div class="pe-spinner"></div><p>Loading...</p></div>';
echo '</div>';

// Edit button + Reports link + content download for teachers.
if ($canmanage && $hasmanifest) {
    $editurl   = new moodle_url('/mod/productexplainer/view.php', ['id' => $id, 'edit' => 1]);
    $reporturl = new moodle_url('/mod/productexplainer/report.php', ['id' => $id]);
    echo '<div class="pe-edit-bar">';
    if (!$buildermode) {
        echo html_writer::link(
            $editurl,
            get_string('editslides', 'productexplainer'),
            ['class' => 'btn btn-secondary btn-sm']
        );
        echo ' ';
        echo html_writer::link(
            $reporturl,
            get_string('viewreports', 'productexplainer'),
            ['class' => 'btn btn-primary btn-sm']
        );
        echo ' ';
    }
    // FEAT-CONTENT-EXPORT: download the generated slide + quiz content for reuse in
    // other plugins. Teacher-only, because the export includes the quiz answer key.
    echo html_writer::span(get_string('exportcontent', 'productexplainer') . ':', 'pe-export-label');
    echo ' ';
    foreach (['txt' => 'exporttxt', 'md' => 'exportmd', 'json' => 'exportjson'] as $fmt => $strkey) {
        $exporturl = new moodle_url('/mod/productexplainer/export.php', [
            'id' => $id, 'format' => $fmt, 'sesskey' => sesskey(),
        ]);
        echo html_writer::link(
            $exporturl,
            get_string($strkey, 'productexplainer'),
            ['class' => 'btn btn-outline-secondary btn-sm']
        );
        echo ' ';
    }
    echo '</div>';
}

echo $OUTPUT->footer();
