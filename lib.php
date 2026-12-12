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
 * Library functions for mod_productexplainer.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Productexplainer supports.
 *
 * @param mixed $feature
 * @return mixed
 */
function productexplainer_supports($feature) {
    if (defined('FEATURE_MOD_PURPOSE') && $feature === FEATURE_MOD_PURPOSE) {
        return MOD_PURPOSE_CONTENT;
    }
    switch ($feature) {
        case FEATURE_MOD_INTRO:
            return true;
        case FEATURE_SHOW_DESCRIPTION:
            return true;
        case FEATURE_GRADE_HAS_GRADE:
            return false;
        case FEATURE_BACKUP_MOODLE2:
            return true;
        case FEATURE_COMPLETION_TRACKS_VIEWS:
            return true;
        case FEATURE_COMPLETION_HAS_RULES:
            return true;
        default:
            return null;
    }
}

/**
 * Productexplainer add instance.
 *
 * @param mixed $productexplainer
 * @param mixed $mform
 * @return mixed
 */
function productexplainer_add_instance($productexplainer, $mform = null) {
    global $DB;
    $productexplainer->timecreated  = time();
    $productexplainer->timemodified = time();
    $productexplainer->manifestjson = null;
    return $DB->insert_record('productexplainer', $productexplainer);
}

/**
 * Productexplainer update instance.
 *
 * @param mixed $productexplainer
 * @param mixed $mform
 * @return mixed
 */
function productexplainer_update_instance($productexplainer, $mform = null) {
    global $DB;
    $productexplainer->timemodified = time();
    $productexplainer->id = $productexplainer->instance;
    return $DB->update_record('productexplainer', $productexplainer);
}

/**
 * Productexplainer delete instance.
 *
 * @param mixed $id
 * @return mixed
 */
function productexplainer_delete_instance($id) {
    global $DB;
    if (!$pe = $DB->get_record('productexplainer', ['id' => $id])) {
        return false;
    }
    $cm = get_coursemodule_from_instance('productexplainer', $id, $pe->course, false, MUST_EXIST);
    $context = context_module::instance($cm->id);
    $fs = get_file_storage();
    $fs->delete_area_files($context->id, 'mod_productexplainer', 'slideimages', $id);
    $fs->delete_area_files($context->id, 'mod_productexplainer', 'slidevoiceovers', $id);
    $DB->delete_records('productexplainer', ['id' => $id]);
    return true;
}

/**
 * Productexplainer pluginfile.
 *
 * @param mixed $course
 * @param mixed $cm
 * @param mixed $context
 * @param mixed $filearea
 * @param mixed $args
 * @param mixed $forcedownload
 * @param array $options
 * @return mixed
 */
function productexplainer_pluginfile($course, $cm, $context, $filearea, $args, $forcedownload, array $options = []) {
    if ($context->contextlevel != CONTEXT_MODULE) {
        return false;
    }
    if ($filearea !== 'slideimages' && $filearea !== 'slidevoiceovers') {
        return false;
    }
    // Only people who can open this activity in its course may fetch its slide pictures and narration.
    require_course_login($course, true, $cm);
    require_capability('mod/productexplainer:view', $context);

    $fs = get_file_storage();
    $itemid  = (int) array_shift($args);
    // Files are stored under the activity's own instance id; any other item id is refused.
    if ($itemid !== (int)$cm->instance) {
        return false;
    }
    $filename = array_pop($args);
    $filepath = $args ? '/' . implode('/', $args) . '/' : '/';
    $file = $fs->get_file($context->id, 'mod_productexplainer', $filearea, $itemid, $filepath, $filename);
    if (!$file) {
        return false;
    }
    send_stored_file($file, 0, 0, $forcedownload, $options);
}

/**
 * Productexplainer get coursemodule info.
 *
 * @param mixed $coursemodule
 * @return mixed
 */
function productexplainer_get_coursemodule_info($coursemodule) {
    global $DB;
    $fields = 'id, name, intro, introformat, timemodified, completionquiz, completionquizpercent';
    if (!$pe = $DB->get_record('productexplainer', ['id' => $coursemodule->instance], $fields)) {
        return false;
    }
    $result = new cached_cm_info();
    $result->name = $pe->name;
    if ($coursemodule->showdescription) {
        $result->content = format_module_intro('productexplainer', $pe, $coursemodule->id, false);
    }
    // Custom rules are evaluated by \mod_productexplainer\completion\custom_completion.
    // Only rule names may appear in customcompletionrules: Moodle validates every key
    // against custom_completion::get_defined_custom_rules(). The pass mark lives beside it.
    $result->customdata['customcompletionrules'] = [
        'completionquiz' => (int)($pe->completionquiz ?? 0),
    ];
    $result->customdata['completionquizpercent'] = (int)($pe->completionquizpercent ?? 100);
    return $result;
}

/**
 * Productexplainer get completion state.
 *
 * @param mixed $course
 * @param mixed $cm
 * @param mixed $userid
 * @param mixed $type
 * @return mixed
 */
function productexplainer_get_completion_state($course, $cm, $userid, $type) {
    global $DB;
    $pe = $DB->get_record('productexplainer', ['id' => $cm->instance], 'id, completionquiz, completionquizpercent', MUST_EXIST);
    if (empty($pe->completionquiz)) {
        return ($type == COMPLETION_AND) ? true : false;
    }
    $minpercent = (int)($pe->completionquizpercent ?? 100);
    $bestscore = $DB->get_field_sql(
        'SELECT MAX(score) FROM {productexplainer_attempts} WHERE productexplainerid = ? AND userid = ?',
        [$pe->id, $userid]
    );
    if ($bestscore === false || $bestscore === null) {
        return false;
    }
    return ((int)$bestscore >= $minpercent);
}

/**
 * Productexplainer get completion active rule descriptions.
 *
 * @param mixed $cm
 * @return mixed
 */
function productexplainer_get_completion_active_rule_descriptions($cm) {
    $descriptions = [];
    $rules = $cm->customdata['customcompletionrules'] ?? [];
    if (!empty($rules['completionquiz'])) {
        $pct  = (int)($cm->customdata['completionquizpercent'] ?? 100);
        $descriptions[] = get_string('completionquiz_desc', 'productexplainer') . ' (' . $pct . '%)';
    }
    return $descriptions;
}
