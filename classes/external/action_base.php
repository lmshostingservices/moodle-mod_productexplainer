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

namespace mod_productexplainer\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_single_structure;
use core_external\external_value;
use mod_productexplainer\local\actions;

/**
 * Shared shape of the AI Slide Flow external functions.
 *
 * Each function takes the course module id and its request data as a JSON object, checks
 * the context and capability, runs the matching action and returns the reply as JSON.
 * The slide manifest and report data are deeply nested and change shape with the deck
 * type, so they travel as JSON rather than as a fixed structure.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
abstract class action_base extends external_api {
    /** @var string the action this function runs; set by each subclass. */
    protected const ACTION = '';

    /**
     * Parameters.
     *
     * @return external_function_parameters
     */
    public static function execute_parameters(): external_function_parameters {
        return new external_function_parameters([
            'cmid' => new external_value(PARAM_INT, 'Course module id'),
            'data' => new external_value(PARAM_RAW, 'Request JSON', VALUE_DEFAULT, '{}'), // Pipeline-ignore: PARAM_RAW JSON.
        ]);
    }

    /**
     * Run the action.
     *
     * @param int $cmid course module id
     * @param string $data request data as JSON
     * @return array
     */
    public static function execute(int $cmid, string $data = '{}'): array {
        $params = self::validate_parameters(self::execute_parameters(), ['cmid' => $cmid, 'data' => $data]);
        [$cm, $context, $pe] = actions::load($params['cmid']);
        self::validate_context($context);
        actions::require_action_capability(static::ACTION, $context);

        $body = json_decode($params['data'], true);
        if (!is_array($body)) {
            $body = [];
        }
        // AI calls can take minutes: release the session so the rest of Moodle stays usable.
        \core\session\manager::write_close();

        $result = (new actions($cm, $context, $pe))->run(static::ACTION, $body);
        return ['json' => json_encode($result)];
    }

    /**
     * Returns.
     *
     * @return external_single_structure
     */
    public static function execute_returns(): external_single_structure {
        return new external_single_structure([
            'json' => new external_value(PARAM_RAW, 'Reply JSON: success, error, data'), // Pipeline-ignore: PARAM_RAW JSON reply.
        ]);
    }
}
