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
 * External functions used by the AI Slide Flow editor, player and report.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$functions = [
    'mod_productexplainer_extract_document' => [
        'classname' => \mod_productexplainer\external\extract_document::class,
        'description' => 'Extract the text of an uploaded PDF or Word document.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:manage',
    ],
    'mod_productexplainer_generate_slides' => [
        'classname' => \mod_productexplainer\external\generate_slides::class,
        'description' => 'Generate a product slide deck with AI.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:manage',
    ],
    'mod_productexplainer_generate_concept' => [
        'classname' => \mod_productexplainer\external\generate_concept::class,
        'description' => 'Generate a seven-slide concept deck with AI.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:manage',
    ],
    'mod_productexplainer_generate_concept_image' => [
        'classname' => \mod_productexplainer\external\generate_concept_image::class,
        'description' => 'Generate and store an AI picture for one slide.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:manage',
    ],
    'mod_productexplainer_save_manifest' => [
        'classname' => \mod_productexplainer\external\save_manifest::class,
        'description' => 'Save the slide deck.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:manage',
    ],
    'mod_productexplainer_get_manifest' => [
        'classname' => \mod_productexplainer\external\get_manifest::class,
        'description' => 'Return the saved slide deck.',
        'type' => 'read',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:view',
    ],
    'mod_productexplainer_generate_voiceover' => [
        'classname' => \mod_productexplainer\external\generate_voiceover::class,
        'description' => 'Narrate one slide and store the audio.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:manage',
    ],
    'mod_productexplainer_generate_quiz_tts' => [
        'classname' => \mod_productexplainer\external\generate_quiz_tts::class,
        'description' => 'Speak a quiz question or feedback to a learner.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:view',
    ],
    'mod_productexplainer_save_quiz_score' => [
        'classname' => \mod_productexplainer\external\save_quiz_score::class,
        'description' => 'Save a learner quiz score.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:view',
    ],
    'mod_productexplainer_save_attempt' => [
        'classname' => \mod_productexplainer\external\save_attempt::class,
        'description' => 'Save a learner attempt with time per slide and answers.',
        'type' => 'write',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:view',
    ],
    'mod_productexplainer_get_report_data' => [
        'classname' => \mod_productexplainer\external\get_report_data::class,
        'description' => 'Return every attempt for the teacher report.',
        'type' => 'read',
        'ajax' => true,
        'capabilities' => 'mod/productexplainer:manage',
    ],
];
