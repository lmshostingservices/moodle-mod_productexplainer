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
 * Slide image upload for mod_productexplainer.
 *
 * Only the image upload is handled here, because it posts browser FormData with a file.
 * Every other editor, player and report request is an external function (db/services.php).
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define('AJAX_SCRIPT', true);

require_once(__DIR__ . '/../../config.php');

$cmid = required_param('cmid', PARAM_INT);
$action = optional_param('action', 'upload_image', PARAM_ALPHANUMEXT);
$slideindex = optional_param('slide_index', 0, PARAM_INT);

[$cm, $context, $pe, $course] = \mod_productexplainer\local\actions::load($cmid);
require_login($course, false, $cm);
require_sesskey();
\mod_productexplainer\local\actions::require_action_capability('upload_image', $context);

header('Content-Type: application/json; charset=utf-8');

if ($action !== 'upload_image') {
    echo json_encode(['success' => false, 'error' => get_string('error_unknownaction', 'mod_productexplainer', s($action))]);
    die();
}
if (empty($_FILES['imagefile']['tmp_name']) || !is_uploaded_file($_FILES['imagefile']['tmp_name'])) {
    echo json_encode(['success' => false, 'error' => get_string('error_noimage', 'mod_productexplainer')]);
    die();
}

$handler = new \mod_productexplainer\local\actions($cm, $context, $pe);
echo json_encode($handler->upload_image($slideindex, $_FILES['imagefile']['tmp_name'], (string)$_FILES['imagefile']['name']));
