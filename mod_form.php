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
 * Activity settings form for mod_productexplainer.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

require_once($CFG->dirroot . '/course/moodleform_mod.php');

/**
 * Mod productexplainer mod form class.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class mod_productexplainer_mod_form extends moodleform_mod {
    /** @var string[] Content and voice language codes offered to teachers. */
    private const VOICE_LANGUAGES = [
        'ar-XA', 'bn-IN', 'bg-BG', 'yue-HK', 'ca-ES', 'hr-HR', 'cs-CZ', 'da-DK', 'nl-BE', 'nl-NL', 'en-AU',
        'en-GB', 'en-IN', 'en-US', 'et-EE', 'fil-PH', 'fi-FI', 'fr-CA', 'fr-FR', 'de-DE', 'el-GR', 'gu-IN',
        'he-IL', 'hi-IN', 'hu-HU', 'is-IS', 'id-ID', 'it-IT', 'ja-JP', 'kn-IN', 'ko-KR', 'lv-LV', 'lt-LT',
        'ms-MY', 'ml-IN', 'cmn-CN', 'cmn-TW', 'mr-IN', 'nb-NO', 'pl-PL', 'pt-BR', 'pt-PT', 'pa-IN', 'ro-RO',
        'ru-RU', 'sr-RS', 'sk-SK', 'sl-SI', 'es-ES', 'es-US', 'sw-KE', 'sv-SE', 'ta-IN', 'te-IN', 'th-TH',
        'tr-TR', 'uk-UA', 'ur-IN', 'vi-VN',
    ];

    /**
     * Definition.
     */
    public function definition() {
        global $CFG, $PAGE;
        $mform = $this->_form;

        $mform->addElement('header', 'general', get_string('general', 'form'));

        $mform->addElement('text', 'name', get_string('name'), ['size' => '64']);
        $mform->setType('name', PARAM_TEXT);
        $mform->addRule('name', null, 'required', null, 'client');
        $mform->addRule('name', get_string('maximumchars', '', 255), 'maxlength', 255, 'client');

        $this->standard_intro_elements();

        // Credit cost info — always visible so teachers know before configuring.
        $td = 'padding:4px 12px 4px 0;font-weight:600;';
        $credithtml  = '<div style="padding:12px 14px;background:#f0fdf4;border:1px solid ' .
            '#22c55e;border-radius:8px;margin:4px 0 8px;">';
        $credithtml .= '<strong style="color:#15803d;font-size:0.95em;">'
            . get_string('credittable_title', 'productexplainer') . '</strong>';
        $credithtml .= '<table style="margin-top:8px;border-collapse:collapse;width:100%;font-size:0.88em;">';
        $rows = [
            ['credittable_generate', 'credittable_generate_cost', 'credittable_generate_note', '#15803d'],
            ['credittable_voiceover', 'credittable_voiceover_cost', 'credittable_voiceover_note', '#d97706'],
            ['credittable_students', 'credittable_students_cost', 'credittable_students_note', '#6b7280'],
        ];
        foreach ($rows as [$label, $cost, $note, $colour]) {
            $credithtml .= '<tr>'
                . '<td style="' . $td . '">' . get_string($label, 'productexplainer') . '</td>'
                . '<td style="padding:4px 8px 4px 0;color:' . $colour . ';font-weight:700;white-space:nowrap;">'
                . get_string($cost, 'productexplainer') . '</td>'
                . '<td style="padding:4px 0;color:#6b7280;">' . get_string($note, 'productexplainer') . '</td>'
                . '</tr>';
        }
        $credithtml .= '</table>';
        $credithtml .= '<p style="margin:8px 0 0;font-size:0.82em;color:#374151;">'
            . get_string('credittable_summary', 'productexplainer') . '</p>';
        $credithtml .= '</div>';
        $mform->addElement('static', 'creditinfo_always', get_string('creditcosts', 'productexplainer'), $credithtml);

        $mform->addElement('header', 'voiceoverheading', get_string('voiceover', 'productexplainer'));

        $mform->addElement('selectyesno', 'enablevoiceover', get_string('enablevoiceover', 'productexplainer'));
        $mform->addHelpButton('enablevoiceover', 'enablevoiceover', 'productexplainer');
        $mform->setDefault('enablevoiceover', 0);

        $languages = [];
        foreach (self::VOICE_LANGUAGES as $code) {
            $languages[$code] = get_string('voicelang_' . str_replace('-', '_', strtolower($code)), 'productexplainer');
        }
        $mform->addElement('select', 'voicelanguage', get_string('voicelanguage', 'productexplainer'), $languages);
        $mform->setDefault('voicelanguage', 'en-AU');
        $mform->hideIf('voicelanguage', 'enablevoiceover', 'eq', 0);

        $voices = [];
        foreach (['Zephyr', 'Aoede', 'Kore', 'Leda', 'Orus', 'Charon', 'Fenrir', 'Puck'] as $voice) {
            $voices[$voice] = get_string('voicestyle_' . strtolower($voice), 'productexplainer');
        }
        $mform->addElement('select', 'voicestyle', get_string('voicestyle', 'productexplainer'), $voices);
        $mform->setDefault('voicestyle', 'Zephyr');
        $mform->hideIf('voicestyle', 'enablevoiceover', 'eq', 0);

        $mform->addElement('selectyesno', 'requirevoiceover', get_string('requirevoiceover', 'productexplainer'));
        $mform->setDefault('requirevoiceover', 1);
        $mform->hideIf('requirevoiceover', 'enablevoiceover', 'eq', 0);

        $mform->addElement('header', 'appearanceheading', get_string('appearanceheading', 'productexplainer'));

        $mform->addElement('text', 'accentcolor', get_string('accentcolor', 'productexplainer'), ['maxlength' => 20, 'size' => 12]);
        $mform->setType('accentcolor', PARAM_TEXT);
        $defaultaccentcolor = '#3b82f6';
        // Method 1: theme_config::load() — most reliable, reads DB directly.
        try {
            $themeconfig = \theme_config::load($PAGE->theme->name);
            if (!empty($themeconfig->settings->brandcolor)) {
                $defaultaccentcolor = $themeconfig->settings->brandcolor;
            } else if (!empty($themeconfig->settings->primarycolor)) {
                $defaultaccentcolor = $themeconfig->settings->primarycolor;
            } else if (!empty($themeconfig->settings->primary)) {
                $defaultaccentcolor = $themeconfig->settings->primary;
            }
            // phpcs:ignore Generic.CodeAnalysis.EmptyStatement.DetectedCatch
        } catch (\Exception $e) {
            // Fall through to next method.
        }
        // Method 2: get_config() for current theme — works when $PAGE->theme isn't populated.
        if ($defaultaccentcolor === '#3b82f6') {
            $themename = !empty($PAGE->theme->name) ? $PAGE->theme->name : '';
            if (!empty($themename)) {
                $bc = get_config('theme_' . $themename, 'brandcolor');
                if (!empty($bc)) {
                    $defaultaccentcolor = $bc;
                } else {
                    $pc = get_config('theme_' . $themename, 'primarycolor');
                    if (!empty($pc)) {
                        $defaultaccentcolor = $pc;
                    }
                }
            }
        }
        // Method 3: parent theme traversal.
        if ($defaultaccentcolor === '#3b82f6' && !empty($PAGE->theme->name)) {
            try {
                $themeconfig = \theme_config::load($PAGE->theme->name);
                if (!empty($themeconfig->parents)) {
                    foreach ($themeconfig->parents as $parent) {
                        $pc = get_config('theme_' . $parent, 'brandcolor');
                        if (!empty($pc)) {
                            $defaultaccentcolor = $pc;
                            break;
                        }
                    }
                }
                // phpcs:ignore Generic.CodeAnalysis.EmptyStatement.DetectedCatch
            } catch (\Exception $e) {
                // Fall through to the next method.
            }
        }
        // Method 4: Boost fallback.
        if ($defaultaccentcolor === '#3b82f6') {
            $bc = get_config('theme_boost', 'brandcolor');
            if (!empty($bc)) {
                $defaultaccentcolor = $bc;
            }
        }
        $mform->setDefault('accentcolor', $defaultaccentcolor);
        $mform->addHelpButton('accentcolor', 'accentcolor', 'productexplainer');

        $transitions = [
            'slide'    => get_string('transition_slide', 'productexplainer'),
            'fade'     => get_string('transition_fade', 'productexplainer'),
            'slide-up' => get_string('transition_slideup', 'productexplainer'),
            'zoom'     => get_string('transition_zoom', 'productexplainer'),
        ];
        $mform->addElement('select', 'slidetransition', get_string('slidetransition', 'productexplainer'), $transitions);
        $mform->setDefault('slidetransition', 'slide');
        $mform->addHelpButton('slidetransition', 'slidetransition', 'productexplainer');

        $mform->addElement('header', 'certificateheading', get_string('certificateheading', 'productexplainer'));

        $mform->addElement('selectyesno', 'enablecertificate', get_string('enablecertificate', 'productexplainer'));
        $mform->setDefault('enablecertificate', 0);
        $mform->addHelpButton('enablecertificate', 'enablecertificate', 'productexplainer');

        $mform->addElement('text', 'cpdpoints', get_string('cpdpoints', 'productexplainer'), ['size' => '5']);
        $mform->setType('cpdpoints', PARAM_INT);
        $mform->setDefault('cpdpoints', 0);
        $mform->addHelpButton('cpdpoints', 'cpdpoints', 'productexplainer');
        $mform->disabledIf('cpdpoints', 'enablecertificate', 'eq', 0);

        $mform->addElement('selectyesno', 'certificatepdf', get_string('certificatepdf', 'productexplainer'));
        $mform->setDefault('certificatepdf', 1);
        $mform->addHelpButton('certificatepdf', 'certificatepdf', 'productexplainer');
        $mform->disabledIf('certificatepdf', 'enablecertificate', 'eq', 0);

        $mform->addElement('text', 'certificatelogourl', get_string('certificatelogourl', 'productexplainer'), ['size' => '60']);
        $mform->setType('certificatelogourl', PARAM_URL);
        $mform->setDefault('certificatelogourl', '');
        $mform->addHelpButton('certificatelogourl', 'certificatelogourl', 'productexplainer');
        $mform->disabledIf('certificatelogourl', 'enablecertificate', 'eq', 0);

        $this->standard_coursemodule_elements();
        $this->add_action_buttons();
    }

    /**
     * Add completion rules.
     *
     * @return mixed
     */
    public function add_completion_rules() {
        $mform = $this->_form;
        $suffix = $this->completion_suffix();
        $quiz = 'completionquiz' . $suffix;
        $percent = 'completionquizpercent' . $suffix;

        $mform->addElement('checkbox', $quiz, '', get_string('completionquiz', 'productexplainer'));
        $mform->addHelpButton($quiz, 'completionquiz', 'productexplainer');

        $options = [
            100 => '100%',
            90  => '90%',
            80  => '80%',
            70  => '70%',
            60  => '60%',
            50  => '50%',
        ];
        $mform->addElement('select', $percent, get_string('completionquizpercent', 'productexplainer'), $options);
        $mform->setDefault($percent, 100);
        $mform->hideIf($percent, $quiz, 'notchecked');

        return [$quiz];
    }

    /**
     * Suffix Moodle 4.3+ adds to completion fields on the bulk "Default activity completion" form.
     *
     * @return string
     */
    protected function completion_suffix(): string {
        return method_exists($this, 'get_suffix') ? $this->get_suffix() : '';
    }

    /**
     * Whether the custom completion rule is switched on.
     *
     * @param array $data Submitted form data.
     * @return bool
     */
    public function completion_rule_enabled($data) {
        return !empty($data['completionquiz' . $this->completion_suffix()]);
    }

    /**
     * Copies the suffixed completion fields back to their column names.
     *
     * @param stdClass $data Submitted form data.
     */
    public function data_postprocessing($data) {
        parent::data_postprocessing($data);
        $suffix = $this->completion_suffix();
        if ($suffix !== '') {
            foreach (['completionquiz', 'completionquizpercent'] as $field) {
                if (isset($data->{$field . $suffix})) {
                    $data->{$field} = $data->{$field . $suffix};
                }
            }
        }
        if (isset($data->completionunlocked)) {
            if (empty($data->completionquiz)) {
                $data->completionquiz = 0;
            }
        }
    }

    /**
     * Fills the suffixed completion fields from the saved values.
     *
     * @param array $defaultvalues Form defaults, passed by reference.
     */
    public function data_preprocessing(&$defaultvalues) {
        parent::data_preprocessing($defaultvalues);
        $suffix = $this->completion_suffix();
        if ($suffix !== '') {
            foreach (['completionquiz', 'completionquizpercent'] as $field) {
                if (isset($defaultvalues[$field])) {
                    $defaultvalues[$field . $suffix] = $defaultvalues[$field];
                }
            }
        }
    }
}
