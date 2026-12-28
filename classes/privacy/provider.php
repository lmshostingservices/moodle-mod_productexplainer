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
 * Privacy Subsystem implementation for mod_productexplainer.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

namespace mod_productexplainer\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\approved_userlist;
use core_privacy\local\request\contextlist;
use core_privacy\local\request\helper;
use core_privacy\local\request\transform;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;

/**
 * Privacy provider: learner attempts (score, time per slide, quiz answers), the LMS Labs AI service and the
 * site's own AI provider.
 */
class provider implements
    \core_privacy\local\metadata\provider,
    \core_privacy\local\request\core_userlist_provider,
    \core_privacy\local\request\plugin\provider {
    /**
     * Describe the data stored and sent.
     *
     * @param collection $collection The collection to add to.
     * @return collection
     */
    public static function get_metadata(collection $collection): collection {
        $collection->add_database_table('productexplainer_attempts', [
            'userid' => 'privacy:metadata:attempts:userid',
            'score' => 'privacy:metadata:attempts:score',
            'timetaken' => 'privacy:metadata:attempts:timetaken',
            'route' => 'privacy:metadata:attempts:route',
            'timecreated' => 'privacy:metadata:attempts:timecreated',
        ], 'privacy:metadata:attempts');
        $collection->add_database_table('productexplainer_slidetimes', [
            'slidetitle' => 'privacy:metadata:slidetimes:slidetitle',
            'timesecs' => 'privacy:metadata:slidetimes:timesecs',
        ], 'privacy:metadata:slidetimes');
        $collection->add_database_table('productexplainer_answers', [
            'qtext' => 'privacy:metadata:answers:qtext',
            'selectedidx' => 'privacy:metadata:answers:selectedidx',
            'iscorrect' => 'privacy:metadata:answers:iscorrect',
        ], 'privacy:metadata:answers');
        $collection->add_external_location_link('lmslabs', [
            'content' => 'privacy:metadata:lmslabs:content',
            'siteid' => 'privacy:metadata:lmslabs:siteid',
        ], 'privacy:metadata:lmslabs');
        $collection->add_external_location_link('byok_aiprovider', [
            'content' => 'privacy:metadata:byok_aiprovider:content',
        ], 'privacy:metadata:byok_aiprovider');
        return $collection;
    }

    /**
     * SQL joining a user's attempts to their module contexts.
     *
     * @return string
     */
    private static function attempts_sql(): string {
        return "FROM {context} ctx
                JOIN {course_modules} cm ON cm.id = ctx.instanceid AND ctx.contextlevel = :contextlevel
                JOIN {modules} m ON m.id = cm.module AND m.name = :modname
                JOIN {productexplainer} pe ON pe.id = cm.instance
                JOIN {productexplainer_attempts} a ON a.productexplainerid = pe.id";
    }

    /**
     * Contexts holding data for a user.
     *
     * @param int $userid The user ID.
     * @return contextlist
     */
    public static function get_contexts_for_userid(int $userid): contextlist {
        $contextlist = new contextlist();
        $contextlist->add_from_sql("SELECT ctx.id " . self::attempts_sql() . " WHERE a.userid = :userid", [
            'contextlevel' => CONTEXT_MODULE,
            'modname' => 'productexplainer',
            'userid' => $userid,
        ]);
        return $contextlist;
    }

    /**
     * Users with data in a context.
     *
     * @param userlist $userlist The user list.
     */
    public static function get_users_in_context(userlist $userlist): void {
        $context = $userlist->get_context();
        if (!$context instanceof \context_module) {
            return;
        }
        $userlist->add_from_sql('userid', "SELECT a.userid " . self::attempts_sql() . " WHERE ctx.id = :ctxid", [
            'contextlevel' => CONTEXT_MODULE,
            'modname' => 'productexplainer',
            'ctxid' => $context->id,
        ]);
    }

    /**
     * Export a user's attempts.
     *
     * @param approved_contextlist $contextlist The approved contexts.
     */
    public static function export_user_data(approved_contextlist $contextlist): void {
        global $DB;
        $userid = $contextlist->get_user()->id;
        foreach ($contextlist->get_contexts() as $context) {
            if (!$context instanceof \context_module) {
                continue;
            }
            $peid = self::instance_id($context);
            if (!$peid) {
                continue;
            }
            $attempts = $DB->get_records(
                'productexplainer_attempts',
                ['productexplainerid' => $peid, 'userid' => $userid],
                'timecreated ASC'
            );
            if (!$attempts) {
                continue;
            }
            $data = [];
            foreach ($attempts as $a) {
                $data[] = (object) [
                    'score' => $a->score,
                    'timetaken' => $a->timetaken,
                    'route' => $a->route,
                    'timecreated' => transform::datetime($a->timecreated),
                    'slides' => array_values(array_map(fn($s) => (object) [
                        'title' => $s->slidetitle,
                        'seconds' => $s->timesecs,
                    ], $DB->get_records('productexplainer_slidetimes', ['attemptid' => $a->id], 'slideidx ASC'))),
                    'answers' => array_values(array_map(fn($q) => (object) [
                        'question' => $q->qtext,
                        'selected' => $q->selectedidx,
                        'correct' => transform::yesno($q->iscorrect),
                    ], $DB->get_records('productexplainer_answers', ['attemptid' => $a->id], 'qidx ASC'))),
                ];
            }
            $contextdata = helper::get_context_data($context, $contextlist->get_user());
            helper::export_context_files($context, $contextlist->get_user());
            writer::with_context($context)->export_data([], $contextdata)
                ->export_data([get_string('privacy:attemptspath', 'mod_productexplainer')], (object) ['attempts' => $data]);
        }
    }

    /**
     * Delete all users' data in a context.
     *
     * @param \context $context The context.
     */
    public static function delete_data_for_all_users_in_context(\context $context): void {
        if ($context instanceof \context_module && ($peid = self::instance_id($context))) {
            self::delete_attempts(['productexplainerid' => $peid]);
        }
    }

    /**
     * Delete one user's data in the approved contexts.
     *
     * @param approved_contextlist $contextlist The approved contexts.
     */
    public static function delete_data_for_user(approved_contextlist $contextlist): void {
        $userid = $contextlist->get_user()->id;
        foreach ($contextlist->get_contexts() as $context) {
            if ($context instanceof \context_module && ($peid = self::instance_id($context))) {
                self::delete_attempts(['productexplainerid' => $peid, 'userid' => $userid]);
            }
        }
    }

    /**
     * Delete several users' data in a context.
     *
     * @param approved_userlist $userlist The approved users.
     */
    public static function delete_data_for_users(approved_userlist $userlist): void {
        $context = $userlist->get_context();
        if (!$context instanceof \context_module || !($peid = self::instance_id($context))) {
            return;
        }
        foreach ($userlist->get_userids() as $userid) {
            self::delete_attempts(['productexplainerid' => $peid, 'userid' => $userid]);
        }
    }

    /**
     * Activity instance id for a module context.
     *
     * @param \context_module $context The context.
     * @return int
     */
    private static function instance_id(\context_module $context): int {
        $cm = get_coursemodule_from_id('productexplainer', $context->instanceid);
        return $cm ? (int) $cm->instance : 0;
    }

    /**
     * Delete attempts and their child rows.
     *
     * @param array $conditions Conditions on productexplainer_attempts.
     */
    private static function delete_attempts(array $conditions): void {
        global $DB;
        $ids = $DB->get_fieldset_select(
            'productexplainer_attempts',
            'id',
            implode(' AND ', array_map(fn($k) => "$k = :$k", array_keys($conditions))),
            $conditions
        );
        if ($ids) {
            [$insql, $inparams] = $DB->get_in_or_equal($ids);
            $DB->delete_records_select('productexplainer_slidetimes', "attemptid $insql", $inparams);
            $DB->delete_records_select('productexplainer_answers', "attemptid $insql", $inparams);
            $DB->delete_records_select('productexplainer_attempts', "id $insql", $inparams);
        }
    }
}
