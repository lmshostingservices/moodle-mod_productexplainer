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
 * mod_productexplainer file.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS-Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

require_once($CFG->dirroot . '/mod/productexplainer/backup/moodle2/restore_productexplainer_stepslib.php');

/**
 * Restore productexplainer activity task class.
 *
 * @package    mod_productexplainer
 * @copyright  2026 AI Grader
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class restore_productexplainer_activity_task extends restore_activity_task {
    /**
     * Define my settings.
     */
    protected function define_my_settings() {
    }

    /**
     * Define my steps.
     */
    protected function define_my_steps() {
        $this->add_step(new restore_productexplainer_activity_structure_step('productexplainer_structure', 'productexplainer.xml'));
    }

    /**
     * Define decode contents.
     *
     * @return mixed
     */
    public static function define_decode_contents() {
        $contents = [];
        $contents[] = new restore_decode_content('productexplainer', ['intro'], 'productexplainer');
        return $contents;
    }

    /**
     * Define decode rules.
     *
     * @return mixed
     */
    public static function define_decode_rules() {
        $rules = [];
        $rules[] = new restore_decode_rule('PRODUCTEXPLAINERVIEWBYID', '/mod/productexplainer/view.php?id=$1', 'course_module');
        $rules[] = new restore_decode_rule('PRODUCTEXPLAINERINDEX', '/mod/productexplainer/index.php?id=$1', 'course');
        return $rules;
    }

    /**
     * Define restore log rules.
     *
     * @return mixed
     */
    public static function define_restore_log_rules() {
        $rules = [];
        $rules[] = new restore_log_rule('productexplainer', 'add', 'view.php?id={course_module}', '{productexplainer}');
        $rules[] = new restore_log_rule('productexplainer', 'update', 'view.php?id={course_module}', '{productexplainer}');
        $rules[] = new restore_log_rule('productexplainer', 'view', 'view.php?id={course_module}', '{productexplainer}');
        return $rules;
    }

    /**
     * Define restore log rules for course.
     *
     * @return mixed
     */
    public static function define_restore_log_rules_for_course() {
        $rules = [];
        $rules[] = new restore_log_rule('productexplainer', 'view all', 'index.php?id={course}', null);
        return $rules;
    }
}
