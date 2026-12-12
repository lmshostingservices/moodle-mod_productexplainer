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

namespace mod_productexplainer\local;

use context_module;
use moodle_url;
use stdClass;

/**
 * The work behind the editor and player requests (generate, save, voiceover, attempts, report).
 *
 * The external functions in classes/external call this after checking the context and
 * capabilities; ajax.php calls it only for the image upload, which needs multipart form data.
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class actions {
    /** @var string[] Actions that change the activity, so need the manage capability. */
    public const WRITE_ACTIONS = [
        'extract_document',
        'generate_slides',
        'generate_concept',
        'generate_concept_image',
        'save_manifest',
        'upload_image',
        'generate_voiceover',
        'get_report_data',
    ];

    /** @var string[] Every action this class answers. */
    public const ACTIONS = [
        'extract_document',
        'generate_slides',
        'generate_concept',
        'generate_concept_image',
        'save_manifest',
        'get_manifest',
        'upload_image',
        'generate_voiceover',
        'generate_quiz_tts',
        'save_quiz_score',
        'save_attempt',
        'get_report_data',
    ];

    /** @var stdClass course module */
    protected $cm;

    /** @var context_module activity context */
    protected $context;

    /** @var stdClass productexplainer record */
    protected $pe;

    /** @var string LMS Labs Site ID */
    protected $siteid;

    /** @var string LMS Labs API key */
    protected $apikey;

    /** @var string LMS Labs service address */
    protected $apibaseurl;

    /**
     * Constructor.
     *
     * @param stdClass $cm course module
     * @param context_module $context activity context
     * @param stdClass $pe productexplainer record
     */
    public function __construct(stdClass $cm, context_module $context, stdClass $pe) {
        global $CFG;
        $this->cm = $cm;
        $this->context = $context;
        $this->pe = $pe;

        $aiconfiglib = $CFG->dirroot . '/local/aiconfig/lib.php';
        if (file_exists($aiconfiglib)) {
            require_once($aiconfiglib);
        }
        if (function_exists('local_aiconfig_get_siteid')) {
            $this->siteid = (string)local_aiconfig_get_siteid('mod_productexplainer');
        } else {
            $this->siteid = trim((string)(get_config('local_aiconfig', 'siteid') ?: get_config('mod_productexplainer', 'siteid')));
        }
        if (function_exists('local_aiconfig_get_apikey')) {
            $this->apikey = (string)local_aiconfig_get_apikey('mod_productexplainer');
        } else {
            $this->apikey = trim((string)(get_config('local_aiconfig', 'apikey') ?: get_config('mod_productexplainer', 'apikey')));
        }
        $this->apibaseurl = rtrim(get_config('local_aiconfig', 'serverurl') ?: 'https://lms-labs.com', '/');
    }

    /**
     * Load the activity for a course module id.
     *
     * @param int $cmid course module id
     * @return array [cm, context, productexplainer record, course]
     */
    public static function load(int $cmid): array {
        global $DB;
        $cm = get_coursemodule_from_id('productexplainer', $cmid, 0, false, MUST_EXIST);
        $context = context_module::instance($cm->id);
        $pe = $DB->get_record('productexplainer', ['id' => $cm->instance], '*', MUST_EXIST);
        $course = $DB->get_record('course', ['id' => $cm->course], '*', MUST_EXIST);
        return [$cm, $context, $pe, $course];
    }

    /**
     * Check the current user may run an action in this activity.
     *
     * @param string $action action name
     * @param context_module $context activity context
     */
    public static function require_action_capability(string $action, context_module $context): void {
        if (in_array($action, self::WRITE_ACTIONS, true)) {
            if (!has_capability('moodle/course:manageactivities', $context)) {
                require_capability('mod/productexplainer:manage', $context);
            }
        } else {
            require_capability('mod/productexplainer:view', $context);
        }
    }

    /**
     * Run an action.
     *
     * @param string $action action name
     * @param array $body request data
     * @return array reply for the browser
     */
    public function run(string $action, array $body): array {
        if (!in_array($action, self::ACTIONS, true) || $action === 'upload_image') {
            return self::fail('error_unknownaction', s($action));
        }
        $method = 'action_' . $action;
        return $this->$method($body);
    }

    /**
     * A failed reply.
     *
     * @param string $key language string in mod_productexplainer
     * @param mixed $a string placeholder value
     * @return array
     */
    protected static function fail(string $key, $a = null): array {
        return ['success' => false, 'error' => get_string($key, 'mod_productexplainer', $a)];
    }

    /**
     * Call the LMS Labs service through Moodle's curl wrapper, so the site's proxy and
     * security settings apply.
     *
     * @param string $path service path, starting with /api/
     * @param array $payload request body
     * @param float|null $credits published price, reported to Client Portal when set
     * @param string $description what was made, for the client's invoice
     * @return array decoded reply
     */
    protected function api_call(string $path, array $payload, ?float $credits = null, string $description = ''): array {
        global $CFG, $USER;
        require_once($CFG->libdir . '/filelib.php');

        $curl = new \curl();
        $curl->setHeader(['Content-Type: application/json', 'Accept: application/json']);
        $raw = $curl->post($this->apibaseurl . $path, json_encode($payload), [
            'CURLOPT_TIMEOUT' => 180,
            'CURLOPT_CONNECTTIMEOUT' => 30,
        ]);
        if ($curl->get_errno() || !empty($curl->error) || $raw === false || $raw === '') {
            return self::fail('error_apiconnection', s($curl->error ?: get_string('error_apinoreply', 'mod_productexplainer')));
        }
        $data = json_decode($raw, true);
        if (!is_array($data)) {
            return self::fail('error_apiresponse');
        }
        // Client Portal (when installed) bills the client: the service's figure, else the published price.
        if ($credits !== null && method_exists('\\local_clientportal\\api', 'record_lmslabs_call')) {
            \local_clientportal\api::record_lmslabs_call(
                (int)$USER->id,
                (int)$this->context->id,
                'mod_productexplainer',
                $data,
                (float)$credits,
                $description
            );
        }
        return $data;
    }

    /**
     * Clamp a number of quiz questions to the 1-10 range the builder offers.
     *
     * @param array $body request data
     * @return int
     */
    protected static function quiz_count(array $body): int {
        return max(1, min(10, (int)($body['quizCount'] ?? 5)));
    }

    /**
     * Save the narration language the builder chose, so voiceover uses the same one.
     *
     * @param array $body request data
     * @return string the language to use
     */
    protected function voice_language_from(array $body): string {
        global $DB;
        $requested = clean_param(trim((string)($body['voiceLanguage'] ?? '')), PARAM_ALPHANUMEXT);
        if ($requested !== '') {
            $this->pe->voicelanguage = $requested;
            $DB->set_field('productexplainer', 'voicelanguage', $requested, ['id' => $this->pe->id]);
        }
        return $this->pe->voicelanguage ?: 'en-AU';
    }

    /**
     * Extract text from an uploaded PDF or Word document.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_extract_document(array $body): array {
        $b64 = (string)($body['fileContent'] ?? '');
        if ($b64 === '') {
            return self::fail('error_nofilecontent');
        }
        return $this->api_call('/api/moodle/product-explainer/extract-document', [
            'siteId' => $this->siteid,
            'apiKey' => $this->apikey,
            'fileContent' => $b64,
            'filename' => clean_filename((string)($body['filename'] ?? 'document.pdf')),
            'mimeType' => clean_param((string)($body['mimeType'] ?? 'application/pdf'), PARAM_TEXT),
        ]);
    }

    /**
     * Generate a product slide deck.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_generate_slides(array $body): array {
        $productname = trim((string)($body['productName'] ?? ''));
        $doccontent = trim((string)($body['documentContent'] ?? ''));
        $numslides = max(3, min(20, (int)($body['slideCount'] ?? 6)));
        $creditstouse = max(1, (int)floor($numslides * 5 / 3));
        $quizcount = self::quiz_count($body);

        if ($productname === '') {
            return self::fail('error_productname');
        }
        $payload = [
            'siteId' => $this->siteid,
            'apiKey' => $this->apikey,
            'productName' => $productname,
            'documentContent' => $doccontent,
            'slideCount' => $numslides,
            'quizCount' => $quizcount,
            'questionCount' => $quizcount,
            'creditsToUse' => $creditstouse,
            'voiceLanguage' => $this->voice_language_from($body),
        ];
        // Bring your own AI: the deck is written on the site's own AI instead of LMS Labs credits.
        if (\mod_productexplainer\byok::uses('text')) {
            return \mod_productexplainer\byok::product($payload);
        }
        return $this->api_call('/api/moodle/product-explainer/generate', $payload, 10, 'Product slides');
    }

    /**
     * Generate a seven-slide concept deck.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_generate_concept(array $body): array {
        $conceptname = trim((string)($body['conceptName'] ?? ''));
        if ($conceptname === '') {
            return self::fail('error_conceptname');
        }
        $quizcount = self::quiz_count($body);
        $payload = [
            'siteId' => $this->siteid,
            'apiKey' => $this->apikey,
            'conceptName' => $conceptname,
            'context' => trim((string)($body['context'] ?? '')),
            'learnerRole' => trim((string)($body['learnerRole'] ?? '')),
            'learningObjective' => trim((string)($body['learningObjective'] ?? '')),
            'ownContent' => trim((string)($body['ownContent'] ?? '')),
            'quizCount' => $quizcount,
            'questionCount' => $quizcount,
            'creditsToUse' => 10,
            'voiceLanguage' => $this->voice_language_from($body),
        ];
        if (\mod_productexplainer\byok::uses('text')) {
            return \mod_productexplainer\byok::concept($payload);
        }
        return $this->api_call('/api/moodle/concept-explainer/generate', $payload, 10, 'Concept slides');
    }

    /**
     * Remove every stored picture for one slide.
     *
     * @param int $slideindex slide number, from 0
     */
    protected function delete_slide_images(int $slideindex): void {
        $fs = get_file_storage();
        foreach (['jpg', 'jpeg', 'png', 'gif', 'webp'] as $ext) {
            $existing = $fs->get_file(
                $this->context->id,
                'mod_productexplainer',
                'slideimages',
                $this->pe->id,
                '/',
                'slide_' . $slideindex . '.' . $ext
            );
            if ($existing) {
                $existing->delete();
            }
        }
    }

    /**
     * The address of a stored file in this activity.
     *
     * @param string $filearea file area
     * @param string $filename file name
     * @return string
     */
    protected function file_url(string $filearea, string $filename): string {
        return moodle_url::make_pluginfile_url(
            $this->context->id,
            'mod_productexplainer',
            $filearea,
            $this->pe->id,
            '/',
            $filename
        )->out(false);
    }

    /**
     * Generate one AI picture for a concept slide and store it in the activity.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_generate_concept_image(array $body): array {
        $slideindex = max(0, (int)($body['slideIndex'] ?? 0));
        $imageprompt = trim((string)($body['imagePrompt'] ?? ''));
        if ($imageprompt === '') {
            return self::fail('error_imageprompt');
        }
        $payload = [
            'siteId' => $this->siteid,
            'apiKey' => $this->apikey,
            'imagePrompt' => $imageprompt,
            'slideIndex' => $slideindex,
            'creditsToUse' => 2,
            'voiceLanguage' => $this->pe->voicelanguage ?: 'en-AU',
            'context' => (string)($body['context'] ?? ''),
        ];
        $result = \mod_productexplainer\byok::uses('image') ? \mod_productexplainer\byok::image($payload)
            : $this->api_call('/api/moodle/concept-explainer/generate-image', $payload, 2, 'Concept image');

        if (empty($result['success']) || empty($result['imageData'])) {
            return ['success' => false, 'error' => $result['error'] ?? get_string('error_imagefailed', 'mod_productexplainer')];
        }
        // The service returns a data URL; keep only the base64 part.
        $rawimagedata = preg_replace('/^data:[^;]+;base64,/', '', (string)$result['imageData']);
        $imagebytes = base64_decode($rawimagedata, true);
        if ($imagebytes === false || $imagebytes === '') {
            return self::fail('error_imagefailed');
        }
        $imagefilename = 'slide_' . $slideindex . '.jpg';
        $this->delete_slide_images($slideindex);
        get_file_storage()->create_file_from_string([
            'contextid' => $this->context->id,
            'component' => 'mod_productexplainer',
            'filearea' => 'slideimages',
            'itemid' => $this->pe->id,
            'filepath' => '/',
            'filename' => $imagefilename,
        ], $imagebytes);

        return [
            'success' => true,
            'imageUrl' => $this->file_url('slideimages', $imagefilename),
            'slideIndex' => $slideindex,
        ];
    }

    /**
     * Store an image the teacher uploaded for a slide.
     *
     * @param int $slideindex slide number, from 0
     * @param string $tmpfile uploaded file path
     * @param string $origname uploaded file name
     * @return array
     */
    public function upload_image(int $slideindex, string $tmpfile, string $origname): array {
        $ext = strtolower(pathinfo(clean_filename($origname), PATHINFO_EXTENSION));
        if (!in_array($ext, ['jpg', 'jpeg', 'png', 'gif', 'webp'], true)) {
            return self::fail('error_imageformat');
        }
        $slideindex = max(0, $slideindex);
        $filename = 'slide_' . $slideindex . '.' . $ext;
        $this->delete_slide_images($slideindex);
        get_file_storage()->create_file_from_pathname([
            'contextid' => $this->context->id,
            'component' => 'mod_productexplainer',
            'filearea' => 'slideimages',
            'itemid' => $this->pe->id,
            'filepath' => '/',
            'filename' => $filename,
        ], $tmpfile);

        return ['success' => true, 'imageUrl' => $this->file_url('slideimages', $filename), 'filename' => $filename];
    }

    /**
     * Save the slide manifest.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_save_manifest(array $body): array {
        $manifest = $body['manifest'] ?? null;
        if (!is_array($manifest)) {
            return self::fail('error_invalidmanifest');
        }
        if (!isset($manifest['slides']) || !is_array($manifest['slides'])) {
            return self::fail('invalidslides');
        }
        manifest_storage::save($this->pe, $manifest, !empty($this->pe->enablevoiceover));
        return ['success' => true];
    }

    /**
     * Return the saved slide manifest.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_get_manifest(array $body): array {
        return ['success' => true, 'manifest' => manifest_storage::decode($this->pe->manifestjson ?? '')];
    }

    /**
     * Build a text-to-speech request.
     *
     * @param array $body request data
     * @param string $text text to speak
     * @param int $credits credits the service charges
     * @return array payload
     */
    protected function tts_payload(array $body, string $text, int $credits): array {
        $language = clean_param((string)($body['language'] ?? ($this->pe->voicelanguage ?: 'en-AU')), PARAM_ALPHANUMEXT);
        $voicename = clean_param((string)($body['voice'] ?? ($this->pe->voicestyle ?: 'Zephyr')), PARAM_ALPHANUMEXT);
        $langparts = explode('-', $language);
        $langcode = $langparts[0] ?: 'en';
        $region = $langparts[1] ?? 'AU';
        return [
            'siteId' => $this->siteid,
            'apiKey' => $this->apikey,
            'text' => $text,
            'languageCode' => $language,
            'voiceId' => $langcode . '-' . $region . '-Chirp3-HD-' . $voicename,
            'voiceGender' => $voicename,
            'creditsToUse' => $credits,
        ];
    }

    /**
     * Narrate one slide and store the audio in the activity.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_generate_voiceover(array $body): array {
        $slideindex = max(0, (int)($body['slideIndex'] ?? 0));
        $text = trim((string)($body['text'] ?? ''));
        if ($text === '') {
            return self::fail('error_novoicetext');
        }
        $payload = $this->tts_payload($body, $text, 3);
        $result = \mod_productexplainer\byok::uses('voice') ? \mod_productexplainer\byok::tts($payload)
            : $this->api_call('/api/moodle/content-creator/tts', $payload, 3, 'Slide voiceover');

        if (empty($result['success']) || empty($result['audioContent'])) {
            return ['success' => false, 'error' => $result['error'] ?? get_string('error_ttsfailed', 'mod_productexplainer')];
        }
        // Validate the audio before writing anything, so a bad reply never replaces working narration.
        try {
            $format = audio_format::decode($result['audioContent'], $result['audioType'] ?? '');
        } catch (\InvalidArgumentException $e) {
            return self::fail('error_retrymanual', $e->getMessage());
        }

        $audiobytes = $format['bytes'];
        // Immutable, unique files keep saved manifests and old recordings safe.
        $audiofilename = 'slide_' . $slideindex . '_' . bin2hex(random_bytes(12)) . '.' . $format['extension'];
        $fs = get_file_storage();
        try {
            $written = $fs->create_file_from_string([
                'contextid' => $this->context->id,
                'component' => 'mod_productexplainer',
                'filearea' => 'slidevoiceovers',
                'itemid' => $this->pe->id,
                'filepath' => '/',
                'filename' => $audiofilename,
                'mimetype' => $format['type'],
            ], $audiobytes);
        } catch (\Throwable $e) {
            $written = null;
        }
        if (
            !$written || (int)$written->get_filesize() !== strlen($audiobytes)
                || hash('sha256', $written->get_content()) !== hash('sha256', $audiobytes)
        ) {
            if ($written) {
                $written->delete();
            }
            return self::fail('error_storenarration', $slideindex + 1);
        }

        return [
            'success' => true,
            'audioUrl' => $this->file_url('slidevoiceovers', $audiofilename),
            'slideIndex' => $slideindex,
            'bytes' => (int)$written->get_filesize(),
            'audioType' => $format['type'],
            'sourceText' => $text,
        ];
    }

    /**
     * Speak a quiz question or feedback for a learner. Nothing is stored.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_generate_quiz_tts(array $body): array {
        $text = trim((string)($body['text'] ?? ''));
        if ($text === '') {
            return self::fail('error_notext');
        }
        $payload = $this->tts_payload($body, $text, 1);
        $result = \mod_productexplainer\byok::uses('voice') ? \mod_productexplainer\byok::tts($payload)
            : $this->api_call('/api/moodle/content-creator/tts', $payload, 0, 'Quiz voice');

        if (empty($result['success']) || empty($result['audioContent'])) {
            return ['success' => false, 'error' => $result['error'] ?? get_string('error_ttsfailed', 'mod_productexplainer')];
        }
        try {
            $format = audio_format::decode($result['audioContent'], $result['audioType'] ?? '');
        } catch (\InvalidArgumentException $e) {
            return ['success' => false, 'error' => $e->getMessage()];
        }
        return ['success' => true, 'audioContent' => $result['audioContent'], 'audioType' => $format['type']];
    }

    /**
     * Mark the activity complete for the current user when the quiz rule is on.
     */
    protected function update_completion(): void {
        global $CFG, $DB, $USER;
        if (empty($this->pe->completionquiz)) {
            return;
        }
        require_once($CFG->libdir . '/completionlib.php');
        $course = $DB->get_record('course', ['id' => $this->cm->course], '*', MUST_EXIST);
        $completion = new \completion_info($course);
        if ($completion->is_enabled($this->cm) == COMPLETION_TRACKING_AUTOMATIC) {
            $completion->update_state($this->cm, COMPLETION_COMPLETE, $USER->id);
        }
    }

    /**
     * Save a quiz score (older players).
     *
     * @param array $body request data
     * @return array
     */
    protected function action_save_quiz_score(array $body): array {
        global $DB, $USER;
        $score = isset($body['score']) ? (int)$body['score'] : -1;
        if ($score < 0 || $score > 100) {
            return self::fail('error_invalidscore');
        }
        $DB->insert_record('productexplainer_attempts', (object)[
            'productexplainerid' => $this->pe->id,
            'userid' => $USER->id,
            'score' => $score,
            'timecreated' => time(),
        ]);
        $this->update_completion();
        return ['success' => true];
    }

    /**
     * Save a learner attempt with time per slide and quiz answers.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_save_attempt(array $body): array {
        global $DB, $USER;
        $score = isset($body['score']) ? (int)$body['score'] : -1;
        if ($score < 0 || $score > 100) {
            return self::fail('error_invalidscore');
        }
        $route = isset($body['route']) ? clean_param($body['route'], PARAM_ALPHANUMEXT) : 'product';
        $slidetimes = isset($body['slidetimes']) && is_array($body['slidetimes']) ? $body['slidetimes'] : [];
        $answers = isset($body['answers']) && is_array($body['answers']) ? $body['answers'] : [];

        $attemptid = $DB->insert_record('productexplainer_attempts', (object)[
            'productexplainerid' => $this->pe->id,
            'userid' => $USER->id,
            'score' => $score,
            'timetaken' => max(0, (int)($body['timetaken'] ?? 0)),
            'route' => substr($route, 0, 10),
            'slidecount' => max(0, (int)($body['slidecount'] ?? 0)),
            'questioncount' => max(0, (int)($body['questioncount'] ?? 0)),
            'timecreated' => time(),
        ]);

        foreach ($slidetimes as $st) {
            if (!is_array($st)) {
                continue;
            }
            $DB->insert_record('productexplainer_slidetimes', (object)[
                'attemptid' => $attemptid,
                'slideidx' => (int)($st['idx'] ?? 0),
                'slidetype' => isset($st['type']) ? clean_param($st['type'], PARAM_TEXT) : '',
                'slidetitle' => isset($st['title'])
                    ? clean_param(\core_text::substr((string)$st['title'], 0, 255), PARAM_TEXT) : '',
                'timesecs' => max(0, (int)($st['secs'] ?? 0)),
            ], false);
        }
        foreach ($answers as $ans) {
            if (!is_array($ans)) {
                continue;
            }
            $DB->insert_record('productexplainer_answers', (object)[
                'attemptid' => $attemptid,
                'qidx' => (int)($ans['qidx'] ?? 0),
                'qtext' => isset($ans['qtext']) ? \core_text::substr(clean_param((string)$ans['qtext'], PARAM_TEXT), 0, 255) : '',
                'selectedidx' => (int)($ans['selectedidx'] ?? 0),
                'correctidx' => (int)($ans['correctidx'] ?? 0),
                'iscorrect' => !empty($ans['iscorrect']) ? 1 : 0,
            ], false);
        }
        $this->update_completion();
        return ['success' => true, 'attemptid' => (int)$attemptid];
    }

    /**
     * Every attempt in the activity, for the teacher's report.
     *
     * @param array $body request data
     * @return array
     */
    protected function action_get_report_data(array $body): array {
        global $DB;
        $attemptsraw = $DB->get_records_sql(
            "SELECT a.*, u.firstname, u.lastname
               FROM {productexplainer_attempts} a
               JOIN {user} u ON u.id = a.userid
              WHERE a.productexplainerid = :peid
           ORDER BY a.timecreated ASC",
            ['peid' => $this->pe->id]
        );
        $slidetimes = [];
        $answers = [];
        if ($attemptsraw) {
            [$insql, $params] = $DB->get_in_or_equal(array_keys($attemptsraw), SQL_PARAMS_NAMED);
            foreach ($DB->get_records_select('productexplainer_slidetimes', "attemptid $insql", $params, 'slideidx ASC') as $st) {
                $slidetimes[$st->attemptid][] = [
                    'slideidx' => (int)$st->slideidx,
                    'slidetype' => (string)$st->slidetype,
                    'slidetitle' => (string)$st->slidetitle,
                    'timesecs' => (int)$st->timesecs,
                ];
            }
            foreach ($DB->get_records_select('productexplainer_answers', "attemptid $insql", $params, 'qidx ASC') as $ans) {
                $answers[$ans->attemptid][] = [
                    'qidx' => (int)$ans->qidx,
                    'qtext' => (string)$ans->qtext,
                    'selectedidx' => (int)$ans->selectedidx,
                    'correctidx' => (int)$ans->correctidx,
                    'iscorrect' => (int)$ans->iscorrect,
                ];
            }
        }
        $attempts = [];
        foreach ($attemptsraw as $att) {
            $attempts[] = [
                'id' => (int)$att->id,
                'userid' => (int)$att->userid,
                'firstname' => (string)$att->firstname,
                'lastname' => (string)$att->lastname,
                'score' => (int)$att->score,
                'timetaken' => (int)($att->timetaken ?? 0),
                'route' => (string)($att->route ?? 'product'),
                'slidecount' => (int)($att->slidecount ?? 0),
                'questioncount' => (int)($att->questioncount ?? 0),
                'timecreated' => (int)$att->timecreated,
                'slidetimes' => $slidetimes[$att->id] ?? [],
                'answers' => $answers[$att->id] ?? [],
            ];
        }
        return ['success' => true, 'attempts' => $attempts];
    }
}
