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
 * Language strings for mod_productexplainer
 *
 * @package    mod_productexplainer
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

defined('MOODLE_INTERNAL') || die();

$string['accentcolor'] = 'Slide accent colour';
$string['accentcolor_help'] = 'Choose the highlight colour used for icons, headings, progress bar and slide dots. Enter a hex colour code (e.g. #3b82f6 for blue, #10b981 for green, #f59e0b for amber). Leave blank to use the default blue.';
$string['apikey'] = 'API Key';
$string['apikey_desc'] = 'Your LMS Labs API Key.';
$string['appearanceheading'] = 'Appearance &amp; transitions';
$string['certificateheading'] = 'Completion certificate';
$string['certificatelogourl'] = 'Certificate logo URL';
$string['certificatelogourl_help'] = 'Paste the full URL of your organisation logo to display on the completion certificate (e.g. https://yoursite.com/logo.png). Leave blank to use the Moodle site logo if one is configured, or the site name as text.';
$string['certificatepdf'] = 'Allow PDF download';
$string['certificatepdf_help'] = 'If enabled, students can download a PDF copy of their certificate using their browser\'s print-to-PDF feature.';
$string['completionquiz'] = 'Pass the knowledge quiz';
$string['completionquiz_desc'] = 'Student must pass the knowledge quiz';
$string['completionquiz_help'] = 'When enabled, the activity is only marked complete after the student achieves the required score on the knowledge quiz at the end of the slides.';
$string['completionquizpercent'] = 'Minimum score required';
$string['cpdpoints'] = 'Continuing professional development (CPD) points';
$string['cpdpoints_help'] = 'Number of Continuing Professional Development (CPD) points to display on the certificate. Set to 0 to hide the CPD points section.';
$string['creditcosts'] = 'Credit costs';
$string['editslides'] = 'Edit slides';
$string['enablecertificate'] = 'Enable certificate';
$string['enablecertificate_help'] = 'When enabled, students receive a beautiful landscape certificate of completion once they finish all slides (and pass the quiz if one is required). The certificate displays the site logo, accent colour, student name, and activity name.';
$string['enablevoiceover'] = 'Enable voiceover';
$string['enablevoiceover_help'] = 'When enabled, a teacher can add AI-generated voiceover narration to each slide. Each slide costs 3 credits to narrate. Students replay voiceovers for free — no credits are charged during student viewing. When voiceover is enabled it will automatically play when each slide loads.';
$string['error_apiconnection'] = 'Could not reach the LMS Labs service: {$a}';
$string['error_apinoreply'] = 'no reply';
$string['error_apiresponse'] = 'The LMS Labs service sent a reply that could not be read.';
$string['error_conceptname'] = 'Concept name is required.';
$string['error_imagefailed'] = 'Image generation failed.';
$string['error_imageformat'] = 'Unsupported image format. Use JPG, PNG, GIF or WebP.';
$string['error_imageprompt'] = 'Image prompt is required.';
$string['error_invalidmanifest'] = 'Invalid manifest.';
$string['error_invalidscore'] = 'Invalid score.';
$string['error_nofilecontent'] = 'No file content was provided.';
$string['error_noimage'] = 'No image file was uploaded.';
$string['error_notext'] = 'No text was provided.';
$string['error_novoicetext'] = 'No voiceover text was provided.';
$string['error_productname'] = 'Product name is required.';
$string['error_retrymanual'] = '{$a} Retry is manual and may charge credits again.';
$string['error_storenarration'] = 'Could not store the narration for slide {$a}. The existing narration has been left in place. Please try again.';
$string['error_ttsfailed'] = 'Voice generation failed.';
$string['error_unknownaction'] = 'Unknown action: {$a}';
$string['exportcontent'] = 'Download content';
$string['exportcontentinfo'] = 'Downloads all generated slide text, narration scripts, AI image prompts and quiz questions, including the correct answers, so the content can be reused elsewhere. The download requires the manage capability.';
$string['exportcontentlabel'] = 'Download content:';
$string['exportcoursecombined'] = 'One combined file';
$string['exportcourseheading'] = 'Download all AI Slide Flow content in this course';
$string['exportcoursezip'] = 'Zip, one file per activity';
$string['exportjson'] = 'JSON (.json)';
$string['exportmd'] = 'Markdown (.md)';
$string['exportnothing'] = 'There is no generated AI Slide Flow content in this course to download yet.';
$string['exporttxt'] = 'Plain text (.txt)';
$string['invalidslides'] = 'The slide manifest is empty or invalid.';
$string['loading'] = 'Loading…';
$string['missingcredentials'] = 'LMS Labs credentials are not configured for this Moodle site.';
$string['modulename'] = 'AI Slide Flow';
$string['modulename_help'] = 'Create AI-powered training slides in two modes: Product Slides (upload a product document and generate structured retail training slides) or Concept Slides (teach any workplace concept with 7 fixed AI-structured slides and AI-generated images). Generating slides costs 10 credits. Concept images are 2 credits each. Voiceover narration is 3 credits per slide.';
$string['modulenameplural'] = 'AI Slide Flows';
$string['name'] = 'Activity name';
$string['narrationincomplete'] = 'Voiceover narration is incomplete or out of date.';
$string['next'] = 'Next';
$string['nocontentyet'] = 'No slides generated yet.';
$string['pluginadministration'] = 'AI Slide Flow administration';
$string['pluginname'] = 'AI Slide Flow';
$string['previous'] = 'Previous';
$string['privacy:attemptspath'] = 'Attempts';
$string['privacy:metadata:answers'] = 'The answer a learner chose for each quiz question in an attempt.';
$string['privacy:metadata:answers:iscorrect'] = 'Whether the answer was correct.';
$string['privacy:metadata:answers:qtext'] = 'The question text.';
$string['privacy:metadata:answers:selectedidx'] = 'The option the learner chose.';
$string['privacy:metadata:attempts'] = 'A record of each time a learner completes the activity.';
$string['privacy:metadata:attempts:route'] = 'The path the learner took through the activity.';
$string['privacy:metadata:attempts:score'] = 'The learner quiz score.';
$string['privacy:metadata:attempts:timecreated'] = 'When the attempt was saved.';
$string['privacy:metadata:attempts:timetaken'] = 'How long the attempt took.';
$string['privacy:metadata:attempts:userid'] = 'The learner who made the attempt.';
$string['privacy:metadata:lmslabs'] = 'When a teacher generates slides, images or voiceover, the content they provide is sent to the LMS Labs AI service at lms-labs.com. No learner data is sent.';
$string['privacy:metadata:lmslabs:content'] = 'The topic, document text or slide text the teacher provides.';
$string['privacy:metadata:lmslabs:siteid'] = 'The Site ID and API key that identify this Moodle site at lms-labs.com.';
$string['privacy:metadata:slidetimes'] = 'How long a learner spent on each slide in an attempt.';
$string['privacy:metadata:slidetimes:slidetitle'] = 'The slide title.';
$string['privacy:metadata:slidetimes:timesecs'] = 'Seconds spent on the slide.';
$string['productexplainer:addinstance'] = 'Add a new AI Slide Flow activity';
$string['productexplainer:manage'] = 'Manage AI Slide Flow content';
$string['productexplainer:view'] = 'View AI Slide Flow';
$string['requirevoiceover'] = 'Require voiceover before advancing';
$string['requirevoiceover_help'] = 'If enabled, students must listen to the full voiceover before the Next arrow becomes active and they can advance to the next slide.';
$string['rpt_allattempts'] = 'All attempts ({$a})';
$string['rpt_answeredcorrect'] = 'Answered {$a}, correct';
$string['rpt_answeredwrong'] = 'Answered {$a->chosen}, the correct answer is {$a->correct}';
$string['rpt_attempts'] = 'Attempts';
$string['rpt_average'] = 'Average';
$string['rpt_avgcompletion'] = 'Average completion time';
$string['rpt_avgscore'] = 'Average score';
$string['rpt_avgslidetime'] = 'Average time per slide (seconds)';
$string['rpt_avgtime'] = 'Average time';
$string['rpt_back'] = 'Back to activity';
$string['rpt_best'] = 'Best';
$string['rpt_classavg'] = 'Class average score';
$string['rpt_correct'] = 'Correct';
$string['rpt_csvqa'] = 'Questions and answers';
$string['rpt_csvscore'] = 'Score (%)';
$string['rpt_csvslidetimes'] = 'Slide times';
$string['rpt_csvtime'] = 'Time taken (s)';
$string['rpt_date'] = 'Date';
$string['rpt_easiest'] = 'Easiest: <strong>{$a->q}</strong> ({$a->pct}% correct)';
$string['rpt_exportclass'] = 'Export class CSV';
$string['rpt_exportstudent'] = 'Export student CSV';
$string['rpt_hardest'] = 'Hardest: <strong>{$a->q}</strong> ({$a->pct}% correct)';
$string['rpt_incorrect'] = 'Incorrect';
$string['rpt_leaderboard'] = 'Student leaderboard';
$string['rpt_loaderror'] = 'Could not load report data. {$a}';
$string['rpt_loading'] = 'Loading…';
$string['rpt_nattempts'] = 'Attempts: {$a}';
$string['rpt_needs2'] = 'At least two attempts are needed to show a trend.';
$string['rpt_noattemptsstudent'] = 'No attempts yet for this student.';
$string['rpt_nodata'] = 'No data yet.';
$string['rpt_noqdata'] = 'No knowledge check data yet. It is recorded when students complete the quiz.';
$string['rpt_noslidetimes'] = 'Slide timing is recorded when students complete the quiz for the first time.';
$string['rpt_noslidetimesold'] = 'Slide timing is recorded for attempts made after the reporting upgrade.';
$string['rpt_passrate'] = 'Pass rate (60% or more)';
$string['rpt_qalatest'] = 'Knowledge check, latest attempt ({$a->score}%, {$a->correct} of {$a->total} correct)';
$string['rpt_qdifficulty'] = 'Knowledge check, percentage correct per question';
$string['rpt_qnum'] = 'Q{$a}';
$string['rpt_questions'] = 'Questions';
$string['rpt_route'] = 'Route';
$string['rpt_score'] = 'Score';
$string['rpt_scoredist'] = 'Score distribution';
$string['rpt_selectstudent'] = 'Select a student to view their results:';
$string['rpt_selectstudenthint'] = 'Select a student above to view their results.';
$string['rpt_selectstudentopt'] = 'Select a student…';
$string['rpt_slidenum'] = 'Slide {$a}';
$string['rpt_slides'] = 'Slides';
$string['rpt_slidetimelatest'] = 'Time spent per slide, latest attempt';
$string['rpt_student'] = 'Student';
$string['rpt_students'] = 'Students';
$string['rpt_subtitle'] = 'Student performance and engagement for this AI Slide Flow activity';
$string['rpt_tabclass'] = 'Class overview';
$string['rpt_tabstudent'] = 'Individual student';
$string['rpt_timetaken'] = 'Time taken';
$string['rpt_title'] = 'Analytics: {$a}';
$string['rpt_totalattempts'] = 'Total attempts';
$string['rpt_trendall'] = 'Score trend, all attempts in date order';
$string['rpt_trendstudent'] = 'Score trend, all attempts';
$string['rpt_unknownerror'] = 'Unknown error';
$string['siteid'] = 'Site ID';
$string['siteid_desc'] = 'Your LMS Labs Site ID (from local_aiconfig or plugin settings).';
$string['slidecount'] = 'Slide {$a->current} of {$a->total}';
$string['slidetransition'] = 'Slide transition effect';
$string['slidetransition_help'] = 'Choose how slides animate when the student navigates between them.';
$string['transition_fade'] = 'Fade';
$string['transition_slide'] = 'Slide left / right';
$string['transition_slideup'] = 'Slide up / down';
$string['transition_zoom'] = 'Zoom in / out';
$string['viewreports'] = 'View reports';
$string['voicelanguage'] = 'Voiceover language';
$string['voicelanguage_help'] = 'Language for the AI voiceover narration.';
$string['voiceover'] = 'Voiceover settings';
$string['voicestyle'] = 'Voiceover voice';
$string['voicestyle_help'] = 'Choose the AI voice for narration.';
