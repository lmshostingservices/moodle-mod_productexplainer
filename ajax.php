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
 * AJAX handler for mod_productexplainer.
 *
 * Actions:
 *   extract_document      - extract text from uploaded PDF/DOCX via server
 *   generate_slides       - call server AI to generate product slides manifest
 *   generate_concept      - call server AI to generate 7-slide concept explainer manifest
 *   generate_concept_image - generate one AI image for a concept slide, store in Moodle file area
 *   save_manifest         - persist manifest JSON to DB
 *   upload_image          - store uploaded slide image in Moodle file area, return URL
 *   generate_voiceover    - generate TTS for a single slide, return audio URL
 *   get_manifest          - return current manifest JSON for the activity
 *
 * @package    mod_productexplainer
 * @copyright  2026 AI Grader
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define('AJAX_SCRIPT', true);
defined('MOODLE_INTERNAL') || die();

header('Content-Type: application/json; charset=utf-8');
@ini_set('display_errors', '0');

try {
    require_once(__DIR__ . '/../../config.php');
    require_login();
    require_once($CFG->libdir . '/filelib.php');
    require_once(__DIR__ . '/classes/local/narration.php');
    require_once(__DIR__ . '/classes/local/audio_format.php');

    $aiconfiglib = $CFG->dirroot . '/local/aiconfig/lib.php';
    if (file_exists($aiconfiglib)) {
        require_once($aiconfiglib);
    }

    $sesskey = optional_param('sesskey', '', PARAM_ALPHANUM);
    if (!confirm_sesskey($sesskey)) {
        echo json_encode(['success' => false, 'error' => 'Session expired. Please refresh the page.']);
        exit;
    }

    if (!isloggedin() || isguestuser()) {
        echo json_encode(['success' => false, 'error' => 'Please log in.']);
        exit;
    }

    $action = optional_param('action', '', PARAM_ALPHANUMEXT);
    $cmid   = optional_param('cmid', 0, PARAM_INT);

    if (empty($action)) {
        echo json_encode(['success' => false, 'error' => 'Missing action.']);
        exit;
    }

    // Credentials via local_aiconfig or plugin settings.
    if (function_exists('local_aiconfig_get_siteid')) {
        $siteid = local_aiconfig_get_siteid('mod_productexplainer');
    } else {
        $siteid = trim(get_config('local_aiconfig', 'siteid') ?? get_config('mod_productexplainer', 'siteid') ?? '');
    }
    if (function_exists('local_aiconfig_get_apikey')) {
        $apikey = local_aiconfig_get_apikey('mod_productexplainer');
    } else {
        $apikey = trim(get_config('local_aiconfig', 'apikey') ?? get_config('mod_productexplainer', 'apikey') ?? '');
    }

    $apibaseurl = rtrim(get_config('local_aiconfig', 'serverurl') ?: 'https://lms-labs.com', '/');

    // Validate cm/instance for actions that need it.
    $needscm = in_array($action, [
        'generate_slides', 'generate_concept', 'generate_concept_image',
        'save_manifest', 'upload_image', 'generate_voiceover', 'generate_quiz_tts', 'get_manifest',
        'save_quiz_score', 'save_attempt', 'get_report_data',
    ]);
    $cm = null;
    $context = null;
    $pe = null;
    if ($needscm) {
        if (empty($cmid)) {
            echo json_encode(['success' => false, 'error' => 'Missing cmid.']);
            exit;
        }
        $cm = get_coursemodule_from_id('productexplainer', $cmid, 0, false, MUST_EXIST);
        $context = context_module::instance($cm->id);
        $pe = $DB->get_record('productexplainer', ['id' => $cm->instance], '*', MUST_EXIST);

        // Require manage capability for write actions.
        $writeactions = [
            'generate_slides',
            'generate_concept',
            'generate_concept_image',
            'save_manifest',
            'upload_image',
            'generate_voiceover',
        ];
        if (in_array($action, $writeactions)) {
            if (
                !has_capability('mod/productexplainer:manage', $context)
                && !has_capability('moodle/course:manageactivities', $context)
            ) {
                echo json_encode(['success' => false, 'error' => 'Permission denied.']);
                exit;
            }
        } else {
            require_capability('mod/productexplainer:view', $context);
        }
    }

    /**
     * Make a call to lms-labs.com.
     *
     * @param string $url
     * @param array $payload
     * @param float|null $credits published price, reported to Client Portal when set
     * @param string $description what was made, for the client's invoice
     * @return array decoded reply
     */
    function pe_api_call($url, $payload, $credits = null, $description = '') {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => json_encode($payload),
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_TIMEOUT        => 180,
            CURLOPT_CONNECTTIMEOUT => 30,
        ]);
        $raw  = curl_exec($ch);
        $err  = curl_error($ch);
        curl_close($ch);
        if ($raw === false) {
            return ['success' => false, 'error' => 'API connection failed: ' . $err];
        }
        $data = json_decode($raw, true);
        $data = is_array($data) ? $data : ['success' => false, 'error' => 'Invalid API response'];
        // Client Portal (when installed) bills the client: the service's figure, else the published price.
        if ($credits !== null && method_exists('\\local_clientportal\\api', 'record_lmslabs_call')) {
            global $USER, $context;
            $contextid = !empty($context) ? (int)$context->id : (int)context_system::instance()->id;
            \local_clientportal\api::record_lmslabs_call(
                (int)$USER->id,
                $contextid,
                'mod_productexplainer',
                $data,
                (float)$credits,
                $description
            );
        }
        return $data;
    }

    // -----------------------------------------------------------------------
    // Release session lock BEFORE any long-running AI API calls.
    // -----------------------------------------------------------------------.
    \core\session\manager::write_close();

    // -----------------------------------------------------------------------
    // ACTION: extract_document
    // -----------------------------------------------------------------------.
    if ($action === 'extract_document') {
        $rawinput  = file_get_contents('php://input');
        $body      = json_decode($rawinput, true);
        $b64       = $body['fileContent'] ?? '';
        $filename  = $body['filename'] ?? 'document.pdf';
        $mimetype  = $body['mimeType'] ?? 'application/pdf';

        if (empty($b64)) {
            echo json_encode(['success' => false, 'error' => 'No file content provided.']);
            exit;
        }

        $result = pe_api_call($apibaseurl . '/api/moodle/product-explainer/extract-document', [
            'siteId'      => $siteid,
            'apiKey'      => $apikey,
            'fileContent' => $b64,
            'filename'    => $filename,
            'mimeType'    => $mimetype,
        ]);

        echo json_encode($result);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: generate_slides (product explainer)
    // -----------------------------------------------------------------------.
    if ($action === 'generate_slides') {
        $rawinput    = file_get_contents('php://input');
        $body        = json_decode($rawinput, true);
        $productname = trim($body['productName'] ?? '');
        $doccontent  = trim($body['documentContent'] ?? '');
        $numslides  = (int)($body['slideCount'] ?? 6);
        if ($numslides < 3) {
            $numslides = 3;
        }
        if ($numslides > 20) {
            $numslides = 20;
        }
        $creditstouse = max(1, (int)floor($numslides * 5 / 3));

        // FIX-QUIZCOUNT-DROPPED: the builder sends the teacher's chosen number of quiz
        // questions as quizCount, but it was never read here and never forwarded to the
        // generator, so the AI always returned its own default (5) no matter what the
        // teacher selected. Clamp to the same 1-10 range the builder input enforces.
        $quizcount = (int)($body['quizCount'] ?? 5);
        if ($quizcount < 1) {
            $quizcount = 1;
        }
        if ($quizcount > 10) {
            $quizcount = 10;
        }

        if (empty($productname)) {
            echo json_encode(['success' => false, 'error' => 'Product name is required.']);
            exit;
        }

        // Accept voiceLanguage from the request body (sent by product builder language selector).
        // If provided, override the DB value and persist it so voiceover generation uses the same language.
        $requestedlang = trim($body['voiceLanguage'] ?? '');
        if ($requestedlang !== '') {
            $pe->voicelanguage = $requestedlang;
            $DB->set_field('productexplainer', 'voicelanguage', $requestedlang, ['id' => $pe->id]);
        }
        $productvoicelanguage = $pe->voicelanguage ?: 'en-AU';

        $payload = [
            'siteId'          => $siteid,
            'apiKey'          => $apikey,
            'productName'     => $productname,
            'documentContent' => $doccontent,
            'slideCount'      => $numslides,
            'quizCount'       => $quizcount,
            'questionCount'   => $quizcount,
            'creditsToUse'    => $creditstouse,
            'voiceLanguage'   => $productvoicelanguage,
        ];
        // Bring your own AI: the deck is written on the site's own AI instead of LMS Labs credits.
        $result = \mod_productexplainer\byok::uses('text') ? \mod_productexplainer\byok::product($payload)
            : pe_api_call($apibaseurl . '/api/moodle/product-explainer/generate', $payload, 10, 'Product slides');

        echo json_encode($result);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: generate_concept (concept explainer — 7 fixed slides)
    // -----------------------------------------------------------------------.
    if ($action === 'generate_concept') {
        $rawinput        = file_get_contents('php://input');
        $body            = json_decode($rawinput, true);
        $conceptname     = trim($body['conceptName'] ?? '');
        $conceptcontext  = trim($body['context'] ?? '');
        $learnerrole     = trim($body['learnerRole'] ?? '');
        $objective       = trim($body['learningObjective'] ?? '');
        $owncontent      = trim($body['ownContent'] ?? '');

        // FIX-QUIZCOUNT-DROPPED: see generate_slides above — quizCount was sent by the
        // concept builder but never forwarded to the generator.
        $quizcount = (int)($body['quizCount'] ?? 5);
        if ($quizcount < 1) {
            $quizcount = 1;
        }
        if ($quizcount > 10) {
            $quizcount = 10;
        }

        if (empty($conceptname)) {
            echo json_encode(['success' => false, 'error' => 'Concept name is required.']);
            exit;
        }

        // Accept voiceLanguage from the request body (sent by concept builder language selector).
        // If provided, override the DB value and persist it so voiceover generation uses the same language.
        $requestedlang = trim($body['voiceLanguage'] ?? '');
        if ($requestedlang !== '') {
            $pe->voicelanguage = $requestedlang;
            $DB->set_field('productexplainer', 'voicelanguage', $requestedlang, ['id' => $pe->id]);
        }
        $conceptvoicelanguage = $pe->voicelanguage ?: 'en-AU';

        $payload = [
            'siteId'           => $siteid,
            'apiKey'           => $apikey,
            'conceptName'      => $conceptname,
            'context'          => $conceptcontext,
            'learnerRole'      => $learnerrole,
            'learningObjective' => $objective,
            'ownContent'       => $owncontent,
            'quizCount'        => $quizcount,
            'questionCount'    => $quizcount,
            'creditsToUse'     => 10,
            'voiceLanguage'    => $conceptvoicelanguage,
        ];
        $result = \mod_productexplainer\byok::uses('text') ? \mod_productexplainer\byok::concept($payload)
            : pe_api_call($apibaseurl . '/api/moodle/concept-explainer/generate', $payload, 10, 'Concept slides');

        echo json_encode($result);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: generate_concept_image — generate one AI image, store in Moodle
    // -----------------------------------------------------------------------.
    if ($action === 'generate_concept_image') {
        $rawinput    = file_get_contents('php://input');
        $body        = json_decode($rawinput, true);
        $slideindex  = (int)($body['slideIndex'] ?? 0);
        $imageprompt = trim($body['imagePrompt'] ?? '');

        if (empty($imageprompt)) {
            echo json_encode(['success' => false, 'error' => 'Image prompt is required.']);
            exit;
        }

        $payload = [
            'siteId'        => $siteid,
            'apiKey'        => $apikey,
            'imagePrompt'   => $imageprompt,
            'slideIndex'    => $slideindex,
            'creditsToUse'  => 2,
            'voiceLanguage' => $pe->voicelanguage ?: 'en-AU',
            'context'       => $body['context'] ?? '',
        ];
        $result = \mod_productexplainer\byok::uses('image') ? \mod_productexplainer\byok::image($payload)
            : pe_api_call($apibaseurl . '/api/moodle/concept-explainer/generate-image', $payload, 2, 'Concept image');

        if (empty($result['success']) || empty($result['imageData'])) {
            echo json_encode(['success' => false, 'error' => $result['error'] ?? 'Image generation failed.']);
            exit;
        }

        // Strip data URL prefix (data:image/jpeg;base64,...) if present — the server
        // returns data URLs from optimizeImageBuffer, not raw base64.
        $rawimagedata = $result['imageData'];
        if (preg_match('/^data:[^;]+;base64,/', $rawimagedata)) {
            $rawimagedata = preg_replace('/^data:[^;]+;base64,/', '', $rawimagedata);
        }

        // Store image bytes in Moodle file area (same filearea as uploaded images).
        $imagebytes    = base64_decode($rawimagedata);
        $imagefilename = 'slide_' . $slideindex . '.jpg';
        $fs = get_file_storage();

        // Delete any existing files for this slide index across all extensions.
        $allowed = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
        foreach ($allowed as $ext) {
            $existing = $fs->get_file(
                $context->id,
                'mod_productexplainer',
                'slideimages',
                $pe->id,
                '/',
                'slide_' . $slideindex . '.' . $ext,
            );
            if ($existing) {
                $existing->delete();
            }
        }

        $filerecord = [
            'contextid' => $context->id,
            'component' => 'mod_productexplainer',
            'filearea'  => 'slideimages',
            'itemid'    => $pe->id,
            'filepath'  => '/',
            'filename'  => $imagefilename,
        ];
        $fs->create_file_from_string($filerecord, $imagebytes);

        $url = moodle_url::make_pluginfile_url(
            $context->id,
            'mod_productexplainer',
            'slideimages',
            $pe->id,
            '/',
            $imagefilename
        );

        echo json_encode([
            'success'    => true,
            'imageUrl'   => $url->out(false),
            'slideIndex' => $slideindex,
        ]);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: save_manifest
    // -----------------------------------------------------------------------.
    if ($action === 'save_manifest') {
        $rawinput = file_get_contents('php://input');
        $body     = json_decode($rawinput, true);
        $manifest = $body['manifest'] ?? null;

        if (!is_array($manifest)) {
            echo json_encode(['success' => false, 'error' => 'Invalid manifest.']);
            exit;
        }
        if (!isset($manifest['slides']) || !is_array($manifest['slides'])) {
            echo json_encode(['success' => false, 'error' => 'Invalid slides.']);
            exit;
        }
        \mod_productexplainer\local\manifest_storage::save($pe, $manifest, !empty($pe->enablevoiceover));

        echo json_encode(['success' => true]);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: get_manifest
    // -----------------------------------------------------------------------.
    if ($action === 'get_manifest') {
        $decoded = \mod_productexplainer\local\manifest_storage::decode($pe->manifestjson ?? '');
        echo json_encode(['success' => true, 'manifest' => $decoded]);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: upload_image
    // -----------------------------------------------------------------------.
    if ($action === 'upload_image') {
        $slideindex = optional_param('slide_index', 0, PARAM_INT);

        if (empty($_FILES['imagefile']['tmp_name'])) {
            echo json_encode(['success' => false, 'error' => 'No image file uploaded.']);
            exit;
        }

        $tmpfile  = $_FILES['imagefile']['tmp_name'];
        $origname = clean_filename($_FILES['imagefile']['name']);
        $ext      = strtolower(pathinfo($origname, PATHINFO_EXTENSION));
        $allowed  = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
        if (!in_array($ext, $allowed)) {
            echo json_encode(['success' => false, 'error' => 'Unsupported image format. Use JPG, PNG, GIF or WebP.']);
            exit;
        }

        $filename = 'slide_' . $slideindex . '.' . $ext;
        $fs = get_file_storage();

        foreach ($allowed as $ext2) {
            $f2 = $fs->get_file(
                $context->id,
                'mod_productexplainer',
                'slideimages',
                $pe->id,
                '/',
                'slide_' . $slideindex . '.' . $ext2,
            );
            if ($f2) {
                $f2->delete();
            }
        }

        $filerecord = [
            'contextid' => $context->id,
            'component' => 'mod_productexplainer',
            'filearea'  => 'slideimages',
            'itemid'    => $pe->id,
            'filepath'  => '/',
            'filename'  => $filename,
        ];
        $storedfile = $fs->create_file_from_pathname($filerecord, $tmpfile);

        $url = moodle_url::make_pluginfile_url(
            $context->id,
            'mod_productexplainer',
            'slideimages',
            $pe->id,
            '/',
            $filename
        );

        echo json_encode(['success' => true, 'imageUrl' => $url->out(false), 'filename' => $filename]);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: generate_voiceover
    // -----------------------------------------------------------------------.
    if ($action === 'generate_voiceover') {
        $rawinput   = file_get_contents('php://input');
        $body       = json_decode($rawinput, true);
        $slideindex = (int)($body['slideIndex'] ?? 0);
        $text       = trim($body['text'] ?? '');
        $language   = $body['language'] ?? ($pe->voicelanguage ?: 'en-AU');
        $voicename  = $body['voice'] ?? ($pe->voicestyle ?: 'Zephyr');

        if (empty($text)) {
            echo json_encode(['success' => false, 'error' => 'No voiceover text provided.']);
            exit;
        }

        $langparts = explode('-', $language);
        $langcode  = $langparts[0] ?? 'en';
        $region    = $langparts[1] ?? 'AU';
        $voiceid   = $langcode . '-' . $region . '-Chirp3-HD-' . $voicename;

        $payload = [
            'siteId'      => $siteid,
            'apiKey'      => $apikey,
            'text'        => $text,
            'languageCode' => $language,
            'voiceId'     => $voiceid,
            'voiceGender' => $voicename,
            'creditsToUse' => 3,
        ];
        $result = \mod_productexplainer\byok::uses('voice') ? \mod_productexplainer\byok::tts($payload)
            : pe_api_call($apibaseurl . '/api/moodle/content-creator/tts', $payload, 3, 'Slide voiceover');

        if (empty($result['success']) || empty($result['audioContent'])) {
            echo json_encode(['success' => false, 'error' => $result['error'] ?? 'TTS generation failed.']);
            exit;
        }

        // FIX-SILENT-EMPTY-NARRATION: this used to decode, delete the old file, write
        // whatever came back and report success unconditionally. If the API returned
        // audioContent that was not valid base64, or was truncated, the slide ended up
        // with a URL recorded in the manifest pointing at a file the browser could not
        // play ("Narration unavailable") — while the generator reported success. The
        // old file was already deleted by then, so a slide that previously worked could
        // be left broken. Validate first, write to a temporary name, verify, then swap.
        try {
            $format = \mod_productexplainer\local\audio_format::decode($result['audioContent'], $result['audioType'] ?? '');
        } catch (\InvalidArgumentException $e) {
            echo json_encode([
                'success' => false,
                'error'   => $e->getMessage() . ' Retry is manual and may charge credits again.',
            ]);
            exit;
        }

        $audiobytes = $format['bytes'];
        // Immutable, unique files keep saved manifests and old recordings safe even if
        // generation succeeds but the browser loses the response or never publishes.
        $audiofilename = 'slide_' . $slideindex . '_' . bin2hex(random_bytes(12)) . '.' . $format['extension'];
        $tempfilename = $audiofilename;
        $fs = get_file_storage();

        // Write the new audio under a temporary name first, so a failure cannot destroy
        // narration that is already working.
        $stale = $fs->get_file($context->id, 'mod_productexplainer', 'slidevoiceovers', $pe->id, '/', $tempfilename);
        if ($stale) {
            $stale->delete();
        }

        $filerecord = [
            'contextid' => $context->id,
            'component' => 'mod_productexplainer',
            'filearea'  => 'slidevoiceovers',
            'itemid'    => $pe->id,
            'filepath'  => '/',
            'filename'  => $tempfilename,
            'mimetype'  => $format['type'],
        ];

        try {
            $written = $fs->create_file_from_string($filerecord, $audiobytes);
        } catch (Throwable $e) {
            $written = null;
        }

        if (
            !$written || (int)$written->get_filesize() !== strlen($audiobytes)
                || hash('sha256', $written->get_content()) !== hash('sha256', $audiobytes)
        ) {
            if ($written) {
                $written->delete();
            }
            echo json_encode([
                'success' => false,
                'error'   => 'Could not store the narration for slide ' . ($slideindex + 1)
                    . '. The existing narration has been left in place. Please try again.',
            ]);
            exit;
        }

        // The new file is good — now replace the old one and rename into place.
        // No destructive rename: the old link remains valid until the teacher publishes.

        $audiourl = moodle_url::make_pluginfile_url(
            $context->id,
            'mod_productexplainer',
            'slidevoiceovers',
            $pe->id,
            '/',
            $audiofilename
        );

        echo json_encode([
            'success'    => true,
            'audioUrl'   => $audiourl->out(false),
            'slideIndex' => $slideindex,
            'bytes'      => (int)$written->get_filesize(),
            'audioType'  => $format['type'],
            'sourceText' => $text,
        ]);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: generate_quiz_tts
    // On-demand Chirp HD TTS for quiz questions and feedback.
    // Accessible by students (view capability only — no file write, returns
    // base64 audio content directly so no Moodle file storage is needed).
    // -----------------------------------------------------------------------.
    if ($action === 'generate_quiz_tts') {
        \core\session\manager::write_close();
        $rawinput  = file_get_contents('php://input');
        $body      = json_decode($rawinput, true);
        $text      = trim($body['text'] ?? '');
        $language  = $body['language'] ?? ($pe->voicelanguage ?: 'en-AU');
        $voicename = $body['voice'] ?? ($pe->voicestyle ?: 'Zephyr');

        if (empty($text)) {
            echo json_encode(['success' => false, 'error' => 'No text provided.']);
            exit;
        }

        $langparts = explode('-', $language);
        $langcode  = $langparts[0] ?? 'en';
        $region    = $langparts[1] ?? 'AU';
        $voiceid   = $langcode . '-' . $region . '-Chirp3-HD-' . $voicename;

        $payload = [
            'siteId'       => $siteid,
            'apiKey'       => $apikey,
            'text'         => $text,
            'languageCode' => $language,
            'voiceId'      => $voiceid,
            'voiceGender'  => $voicename,
            'creditsToUse' => 1,
        ];
        $result = \mod_productexplainer\byok::uses('voice') ? \mod_productexplainer\byok::tts($payload)
            : pe_api_call($apibaseurl . '/api/moodle/content-creator/tts', $payload, 0, 'Quiz voice');

        if (empty($result['success']) || empty($result['audioContent'])) {
            echo json_encode(['success' => false, 'error' => $result['error'] ?? 'TTS generation failed.']);
            exit;
        }

        try {
            $format = \mod_productexplainer\local\audio_format::decode($result['audioContent'], $result['audioType'] ?? '');
        } catch (\InvalidArgumentException $e) {
            echo json_encode(['success' => false, 'error' => $e->getMessage()]);
            exit;
        }
        echo json_encode(['success' => true, 'audioContent' => $result['audioContent'], 'audioType' => $format['type']]);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: save_quiz_score  (legacy — kept for backward compatibility)
    // -----------------------------------------------------------------------.
    if ($action === 'save_quiz_score') {
        global $USER;
        $rawinput = file_get_contents('php://input');
        $body     = json_decode($rawinput, true);
        $score    = isset($body['score']) ? (int)$body['score'] : -1;

        if ($score < 0 || $score > 100) {
            echo json_encode(['success' => false, 'error' => 'Invalid score.']);
            exit;
        }

        require_once($CFG->dirroot . '/lib/completionlib.php');

        $attempt = new stdClass();
        $attempt->productexplainerid = $pe->id;
        $attempt->userid             = $USER->id;
        $attempt->score              = $score;
        $attempt->timecreated        = time();
        $DB->insert_record('productexplainer_attempts', $attempt);

        if (!empty($pe->completionquiz)) {
            $course = $DB->get_record('course', ['id' => $cm->course], '*', MUST_EXIST);
            $completion = new completion_info($course);
            if ($completion->is_enabled($cm) == COMPLETION_TRACKING_AUTOMATIC) {
                $completion->update_state($cm, COMPLETION_COMPLETE, $USER->id);
            }
        }

        echo json_encode(['success' => true]);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: save_attempt  (v1.0.29+ rich analytics payload — student-facing)
    // -----------------------------------------------------------------------.
    if ($action === 'save_attempt') {
        global $USER;
        $rawinput   = file_get_contents('php://input');
        $body       = json_decode($rawinput, true);
        $score      = isset($body['score']) ? (int)$body['score'] : -1;
        $timetaken  = isset($body['timetaken']) ? (int)$body['timetaken'] : 0;
        $route      = isset($body['route']) ? clean_param($body['route'], PARAM_ALPHANUMEXT) : 'product';
        $slidecount = isset($body['slidecount']) ? (int)$body['slidecount'] : 0;
        $qcount     = isset($body['questioncount']) ? (int)$body['questioncount'] : 0;
        $slidetimes = isset($body['slidetimes'])  && is_array($body['slidetimes']) ? $body['slidetimes'] : [];
        $answers    = isset($body['answers'])     && is_array($body['answers']) ? $body['answers'] : [];

        if ($score < 0 || $score > 100) {
            echo json_encode(['success' => false, 'error' => 'Invalid score.']);
            exit;
        }

        require_once($CFG->dirroot . '/lib/completionlib.php');

        // Insert attempt record.
        $attempt = new stdClass();
        $attempt->productexplainerid = $pe->id;
        $attempt->userid             = $USER->id;
        $attempt->score              = $score;
        $attempt->timetaken          = max(0, $timetaken);
        $attempt->route              = substr($route, 0, 10);
        $attempt->slidecount         = max(0, $slidecount);
        $attempt->questioncount      = max(0, $qcount);
        $attempt->timecreated        = time();
        $attemptid = $DB->insert_record('productexplainer_attempts', $attempt);

        // Insert slide time records (guard: new table may not exist on old installs mid-upgrade).
        if ($DB->get_manager()->table_exists('productexplainer_slidetimes')) {
            foreach ($slidetimes as $st) {
                if (!is_array($st)) {
                    continue;
                }
                $rec = new stdClass();
                $rec->attemptid  = $attemptid;
                $rec->slideidx   = isset($st['idx']) ? (int)$st['idx'] : 0;
                $rec->slidetype  = isset($st['type']) ? clean_param($st['type'], PARAM_TEXT) : '';
                $rec->slidetitle = isset($st['title']) ? clean_param(substr($st['title'], 0, 255), PARAM_TEXT) : '';
                $rec->timesecs   = isset($st['secs']) ? max(0, (int)$st['secs']) : 0;
                $DB->insert_record('productexplainer_slidetimes', $rec, false);
            }
        }

        // Insert answer records.
        if ($DB->get_manager()->table_exists('productexplainer_answers')) {
            foreach ($answers as $ans) {
                if (!is_array($ans)) {
                    continue;
                }
                $rec = new stdClass();
                $rec->attemptid   = $attemptid;
                $rec->qidx        = isset($ans['qidx']) ? (int)$ans['qidx'] : 0;
                $rec->qtext       = isset($ans['qtext']) ? substr(clean_param($ans['qtext'], PARAM_TEXT), 0, 255) : '';
                $rec->selectedidx = isset($ans['selectedidx']) ? (int)$ans['selectedidx'] : 0;
                $rec->correctidx  = isset($ans['correctidx']) ? (int)$ans['correctidx'] : 0;
                $rec->iscorrect   = !empty($ans['iscorrect']) ? 1 : 0;
                $DB->insert_record('productexplainer_answers', $rec, false);
            }
        }

        // Handle activity completion.
        if (!empty($pe->completionquiz)) {
            $course = $DB->get_record('course', ['id' => $cm->course], '*', MUST_EXIST);
            $completion = new completion_info($course);
            if ($completion->is_enabled($cm) == COMPLETION_TRACKING_AUTOMATIC) {
                $completion->update_state($cm, COMPLETION_COMPLETE, $USER->id);
            }
        }

        echo json_encode(['success' => true, 'attemptid' => (int)$attemptid]);
        exit;
    }

    // -----------------------------------------------------------------------
    // ACTION: get_report_data  (teacher-facing — requires manage capability)
    // -----------------------------------------------------------------------.
    if ($action === 'get_report_data') {
        if (
            !has_capability('mod/productexplainer:manage', $context)
            && !has_capability('moodle/course:manageactivities', $context)
        ) {
            echo json_encode(['success' => false, 'error' => 'Permission denied.']);
            exit;
        }

        $sql = "SELECT a.*, u.firstname, u.lastname
                FROM {productexplainer_attempts} a
                JOIN {user} u ON u.id = a.userid
                WHERE a.productexplainerid = :peid
                ORDER BY a.timecreated ASC";
        $attemptsraw = $DB->get_records_sql($sql, ['peid' => $pe->id]);

        $hasslidetimes = $DB->get_manager()->table_exists('productexplainer_slidetimes');
        $hasanswers    = $DB->get_manager()->table_exists('productexplainer_answers');

        $attempts = [];
        foreach ($attemptsraw as $att) {
            $slidetimes = [];
            if ($hasslidetimes) {
                foreach ($DB->get_records('productexplainer_slidetimes', ['attemptid' => $att->id], 'slideidx ASC') as $st) {
                    $slidetimes[] = [
                        'slideidx'   => (int)$st->slideidx,
                        'slidetype'  => (string)$st->slidetype,
                        'slidetitle' => (string)$st->slidetitle,
                        'timesecs'   => (int)$st->timesecs,
                    ];
                }
            }
            $answers = [];
            if ($hasanswers) {
                foreach ($DB->get_records('productexplainer_answers', ['attemptid' => $att->id], 'qidx ASC') as $ans) {
                    $answers[] = [
                        'qidx'        => (int)$ans->qidx,
                        'qtext'       => (string)$ans->qtext,
                        'selectedidx' => (int)$ans->selectedidx,
                        'correctidx'  => (int)$ans->correctidx,
                        'iscorrect'   => (int)$ans->iscorrect,
                    ];
                }
            }
            $attempts[] = [
                'id'            => (int)$att->id,
                'userid'        => (int)$att->userid,
                'firstname'     => (string)$att->firstname,
                'lastname'      => (string)$att->lastname,
                'score'         => (int)$att->score,
                'timetaken'     => isset($att->timetaken) ? (int)$att->timetaken : 0,
                'route'         => isset($att->route) ? (string)$att->route : 'product',
                'slidecount'    => isset($att->slidecount) ? (int)$att->slidecount : 0,
                'questioncount' => isset($att->questioncount) ? (int)$att->questioncount : 0,
                'timecreated'   => (int)$att->timecreated,
                'slidetimes'    => $slidetimes,
                'answers'       => $answers,
            ];
        }

        echo json_encode(['success' => true, 'attempts' => $attempts]);
        exit;
    }

    echo json_encode(['success' => false, 'error' => 'Unknown action: ' . $action]);
    exit;
} catch (Throwable $e) {
    echo json_encode(['success' => false, 'error' => 'Server error: ' . $e->getMessage()]);
    exit;
}
