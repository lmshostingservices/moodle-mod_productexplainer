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

#[\PHPUnit\Framework\Attributes\CoversClass(action_base::class)]
/**
 * Tests for the AI Slide Flow external functions.
 *
 * @package    mod_productexplainer
 * @category   test
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \mod_productexplainer\external\action_base
 * @covers     \mod_productexplainer\local\actions
 */
final class actions_test extends \advanced_testcase {
    /**
     * Call an external function the way core/ajax does and decode its reply.
     *
     * @param string $class external function class
     * @param int $cmid course module id
     * @param array $data request data
     * @return array
     */
    private function call(string $class, int $cmid, array $data): array {
        $result = $class::execute($cmid, json_encode($data));
        $result = external_api::clean_returnvalue($class::execute_returns(), $result);
        return json_decode($result['json'], true);
    }

    /**
     * A teacher saves the deck, a learner reads it and saves an attempt, and only the teacher sees the report.
     */
    public function test_teacher_and_learner_flow(): void {
        global $DB;
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course(['enablecompletion' => 1]);
        $teacher = $this->getDataGenerator()->create_and_enrol($course, 'editingteacher');
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $pe = $this->getDataGenerator()->create_module('productexplainer', ['course' => $course->id]);

        $manifest = [
            'mode' => 'product',
            'slides' => [['type' => 'product-overview', 'title' => 'One', 'productName' => 'Widget']],
        ];
        $this->setUser($teacher);
        $this->assertTrue($this->call(save_manifest::class, $pe->cmid, ['manifest' => $manifest])['success']);
        $this->assertFalse($this->call(save_manifest::class, $pe->cmid, ['manifest' => 'nope'])['success']);
        $this->assertFalse($this->call(generate_slides::class, $pe->cmid, [])['success']);

        $this->setUser($student);
        $reply = $this->call(get_manifest::class, $pe->cmid, []);
        $this->assertSame('One', $reply['manifest']['slides'][0]['title']);
        $saved = $this->call(save_attempt::class, $pe->cmid, [
            'score' => 80, 'timetaken' => 30, 'route' => 'product',
            'slidetimes' => [['idx' => 0, 'type' => 'product-overview', 'title' => 'One', 'secs' => 12]],
            'answers' => [['qidx' => 0, 'qtext' => 'Q?', 'selectedidx' => 1, 'correctidx' => 1, 'iscorrect' => true]],
        ]);
        $this->assertTrue($saved['success']);
        $this->assertFalse($this->call(save_attempt::class, $pe->cmid, ['score' => 101])['success']);
        $this->assertEquals(1, $DB->count_records('productexplainer_slidetimes', ['attemptid' => $saved['attemptid']]));

        try {
            $this->call(get_report_data::class, $pe->cmid, []);
            $this->fail('A learner must not read the report.');
        } catch (\required_capability_exception $e) {
            $this->assertSame('nopermissions', $e->errorcode);
        }

        $this->setUser($teacher);
        $report = $this->call(get_report_data::class, $pe->cmid, []);
        $this->assertCount(1, $report['attempts']);
        $this->assertSame(80, $report['attempts'][0]['score']);
        $this->assertCount(1, $report['attempts'][0]['answers']);
    }

    /**
     * Learners cannot change the deck, and people outside the course cannot reach the activity.
     */
    public function test_access_is_checked(): void {
        $this->resetAfterTest();
        $course = $this->getDataGenerator()->create_course();
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $outsider = $this->getDataGenerator()->create_user();
        $pe = $this->getDataGenerator()->create_module('productexplainer', ['course' => $course->id]);

        $this->setUser($student);
        try {
            $this->call(save_manifest::class, $pe->cmid, ['manifest' => ['slides' => []]]);
            $this->fail('A learner must not save the deck.');
        } catch (\required_capability_exception $e) {
            $this->assertSame('nopermissions', $e->errorcode);
        }

        $this->setUser($outsider);
        $this->expectException(\require_login_exception::class);
        $this->call(get_manifest::class, $pe->cmid, []);
    }
}
