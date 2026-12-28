// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle. If not, see <http://www.gnu.org/licenses/>.

/**
 * Slide editor and player for AI Slide Flow.
 *
 * @module     mod_productexplainer/player
 * @copyright  2026 LMS Labs
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
/* eslint-disable max-len -- long inline SVG icons and status messages are kept verbatim. */
/* jshint ignore:start */
define('mod_productexplainer/player', [
    'mod_productexplainer/narration', 'core/ajax', 'core/str', 'core/templates', 'core/notification'
], function(narration, Ajax, Str, Templates, Notification) {
    'use strict';

    // Strings loaded by init() through core/str. Kept here because Moodle can replace M.str
    // with the page's own string list after this module has started.
    var loadedStrings = {};

    /**
     * A string from this plugin's language pack, with {$a} or {$a->name} filled in.
     *
     * @param {string} key string identifier
     * @param {*} a placeholder value
     * @returns {string}
     */
    function langStr(key, a) {
        var value = loadedStrings[key];
        if (typeof value !== 'string') {
            return '[[' + key + ',mod_productexplainer]]';
        }
        if (a === undefined || a === null) {
            return value;
        }
        if (typeof a !== 'object') {
            return value.replace(/\{\$a\}/g, function() {
                return String(a);
            });
        }
        Object.keys(a).forEach(function(name) {
            value = value.split('{$a->' + name + '}').join(String(a[name]));
        });
        return value;
    }

    // ── Inline SVG icons ────────────────────────────────────────────────────────
    var ICONS = {
        sparkles: '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.582a.5.5 0 0 1 0 .962L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>',
        mic:      '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
        upload:   '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
        save:     '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
        chevL:    '<svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
        chevR:    '<svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>',
        image:    '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
        play:     '<svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3" fill="white"/></svg>',
        pause:    '<svg viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16" fill="white"/><rect x="14" y="4" width="4" height="16" fill="white"/></svg>',
        box:      '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>',
        target:   '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
        star:     '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
        'circle-check': '<svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="9 12 11 14 15 10"/></svg>',
        trophy:   '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>',
        user:     '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
        users:    '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
        briefcase: '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
        tool:     '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
        settings: '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
        link:     '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
        edit:     '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
        x:        '<svg viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
        headphones: '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
        lightbulb:  '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.1 1 2.9.8.8 1.4 1.9 1.4 3.1"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>',
        check:      '<svg viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
        alert:      '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
        zap:        '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
        clipboard:  '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>',
        eye:        '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
        bookmark:   '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
        award:      '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/></svg>',
        download:   '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
        video:      '<svg viewBox="0 0 24 24" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
        plus:       '<svg viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
        lock:       '<svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    };

    /**
     *
     * @param {*} name
     */
    function icon(name) {
        return Object.prototype.hasOwnProperty.call(ICONS, name) ? ICONS[name] : '';
    }

    // The newest render asked for in each element, so that a slow render never replaces a newer one.
    var renderTokens = new WeakMap();

    /**
     * Render one of the plugin's templates into an element.
     *
     * @param {HTMLElement} el element whose contents are replaced
     * @param {string} name template name without the component
     * @param {object} context template context
     * @returns {Promise<boolean>} true once the element shows this render, false when a newer one replaced it
     */
    function renderInto(el, name, context) {
        var token = (renderTokens.get(el) || 0) + 1;
        renderTokens.set(el, token);
        return Templates.renderForPromise('mod_productexplainer/' + name, Object.assign({icons: ICONS}, context))
            .then(function(result) {
                if (renderTokens.get(el) !== token) {
                    return false;
                }
                Templates.replaceNodeContents(el, result.html, result.js);
                return true;
            }).catch(function(error) {
                Notification.exception(error);
                return false;
            });
    }

    /**
     * A value from the slide data as text.
     *
     * @param {*} value the value
     * @returns {string}
     */
    function txt(value) {
        return value === null || value === undefined ? '' : String(value);
    }

    // ── State ───────────────────────────────────────────────────────────────────
    var cfg = {};
    var manifest = null;
    var currentSlide = 0;
    var pendingImageUploads = {}; // SlideIndex -> File
    var addImagePendingFile = null; // File chosen in the Add Image Slide form
    var audioElements = {};
    // eslint-disable-next-line no-unused-vars
    var isPlayingAudio = false;
    var audioBlocked = {}; // SlideIndex -> true when the browser refused to autoplay it
    var audioFailed = {}; // SlideIndex -> true when the audio file could not be loaded
    var lastVoiceoverError = '';
    var listenedSlides = {};
    var videoWatched = {}; // Tracks which must-watch video slides have been fully viewed
    var ytMsgListenerBound = false; // Ensure YouTube postMessage listener is attached only once
    var isBuilderPreviewMode = false;
    var totalSlides = 0;
    // eslint-disable-next-line no-unused-vars
    var certificateShown = false;
    var uploadedDocContent = '';
    // eslint-disable-next-line no-unused-vars
    var uploadedDocName = '';
    var selectedSlideCount = 6;
    var selectedQuizCount = 5;
    var selectedMode = ''; // 'product' | 'concept'
    var builderApp = null; // Reference to the app DOM element for sub-builders
    var conceptUploadedDocContent = '';
    // eslint-disable-next-line no-unused-vars
    var conceptUploadedDocName = '';
    var conceptSelectedLanguage = ''; // Set on renderConceptBuilder, used for generate & voiceover
    var selectedVoiceStyle = ''; // Chosen in voiceover panel; falls back to cfg.voiceStyle || 'Zephyr'
    var generationRunning = false;
    var presentationStarted = false;
    var playerGlobalListeners = [];
    /**
     *
     * @param {*} target
     * @param {*} name
     * @param {*} handler
     */
    function bindPlayerGlobal(target, name, handler) {
        target.addEventListener(name, handler);
        playerGlobalListeners.push(function() {
 target.removeEventListener(name, handler);
});
    }
    /**
     *
     */
    function refreshAdvanceControls() {
        var allowed = canAdvanceFromSlide(currentSlide, manifest.slides);
        var next = document.getElementById('pe-next-btn');
        if (next) {
 next.disabled = !allowed || (currentSlide === totalSlides - 1 && !quizQuestions.length);
}
        ['pe-quiz-cta-btn', 'pe-cert-footer-btn'].forEach(function(id) {
            var el = document.getElementById(id);
            if (el) {
 el.disabled = !allowed;
}
        });
    }
    var disabledAuthoring = [];
    /**
     *
     * @param {*} value
     */
    function setGenerationRunning(value) {
        var wasRunning = generationRunning;
        generationRunning = value;
        if (value) {
            if (!wasRunning) {
 disabledAuthoring = [];
}
            var root = builderApp || document.getElementById('pe-app');
            if (root) {
 root.querySelectorAll('button,input,select,textarea').forEach(function(el) {
                if (!el.disabled) {
 disabledAuthoring.push(el); el.disabled = true;
}
            });
}
        } else {
            disabledAuthoring.forEach(function(el) {
 el.disabled = false;
});
            disabledAuthoring = [];
        }
    }
    window.addEventListener('beforeunload', function(e) {
        if (generationRunning) {
 e.preventDefault(); e.returnValue = '';
}
    });

    // ── Quiz state ───────────────────────────────────────────────────────────
    var quizQuestions = []; // From manifest.quizQuestions
    var quizCurrentQ = 0; // Position within quizOrder (NOT the question index)
    var quizScore = 0; // Derived from quizResultMap — see recalcQuizScore()
    var quizSelected = null; // Selected option index (0–3)
    var quizAnswered = false;
    // FEAT-QUIZ-RETRY-WRONG: quizOrder holds the question indices presented in the
    // current run. A full run is [0..n-1]; a "retry incorrect" run holds only the
    // indices the student got wrong. quizResultMap remembers the outcome of every
    // question across runs (real question index -> true/false) so a retry of one
    // wrong question lifts the score for the whole quiz instead of restarting it.
    var quizOrder = [];
    var quizResultMap = {};
    var quizRetryMode = false;
    var quizPassed = false; // Whether the last completed run met the pass mark
    var quizNextTimer = null; // Pending 'unstick the Next button' safety timer
    var quizAttemptSaved = false; // Slide-time data is only sent with the first save of a sitting
    var quizAudioCtx = null;
    var quizCurrentAudio = null; // Currently-playing Chirp HD quiz audio element
    var quizTtsGenId = 0; // Incremented on each speakQuizText call; stale AJAX responses are discarded
    var quizPlaybackTimer = null;
    var quizStartTimer = null;
    var quizAudioUrl = null;

    // ── Attempt tracking (rich analytics for teacher reporting) ───────────────
    var attemptStartTime = 0; // Ms timestamp when player initialised
    var lastSlideIdx = -1; // Previous slide index (for dwell-time calc)
    var slideEntryTime = 0; // Ms timestamp when current slide became active
    var attemptSlideTimes = {}; // { idx: {idx, type, title, secs} }
    var attemptAnswers = []; // [{qidx, qtext, selectedidx, correctidx, iscorrect}]

    // Credit formula: Math.floor(count * 5/3) — verified: 6→10, 8→13, 10→16, 12→20.
    /**
     *
     * @param {*} count
     */
    function slideCredits(count) {
        return Math.max(1, Math.floor(count * 5 / 3));
    }
    var VO_CREDITS_PER_SLIDE = 3; // Matches the voiceover price charged in classes/local/actions.php.

    // Bring your own AI: work that runs on the site's own AI costs no LMS Labs credits.
    /**
     *
     * @param {*} kind
     */
    function ownAi(kind) {
        return !!(cfg && cfg.ownAi && cfg.ownAi[kind]);
    }

    /**
     *
     */
    function voiceCost() {
        return ownAi('voice') ? langStr('pl_voicecost_ownai') : langStr('pl_voicecost_credits');
    }
    /**
     *
     * @param {*} count
     */
    function genBtnLabel(count) {
        return icon('sparkles') + langStr('pl_genslides', count) + ' <span class="pe-credit-badge">' + genCost(count) + '</span>';
    }
    /**
     * Cost of generating a product deck, as text.
     *
     * @param {number} count number of slides
     * @returns {string}
     */
    function genCost(count) {
        return ownAi('text') ? langStr('pl_ownai') : langStr('pl_ncredits', slideCredits(count));
    }
    /**
     *
     * @param {*} count
     */
    function voPanelDesc(count) {
        if (ownAi('voice')) {
            return langStr('pl_vodesc_ownai', count);
        }
        return langStr('pl_vodesc_credits', {slides: count, credits: count * VO_CREDITS_PER_SLIDE});
    }
    /**
     *
     */
    function conceptBadge() {
        if (ownAi('text')) {
            return ownAi('image') ? langStr('pl_ownai') : langStr('pl_ownai_imagecredits');
        }
        return ownAi('image') ? langStr('pl_ncredits', 10) : langStr('pl_ncredits_images', 10);
    }
    /**
     *
     */
    function conceptCostNote() {
        var text = ownAi('text') ? langStr('pl_conceptnote_text_ownai') : langStr('pl_conceptnote_text_credits');
        var images = ownAi('image') ? langStr('pl_conceptnote_img_ownai') : langStr('pl_conceptnote_img_credits');
        return langStr('pl_conceptnote', {text: text, images: images});
    }

    // Every language string this module uses itself (the templates load their own), fetched in one request before the first render.
    var STRING_KEYS = [
        'pl_cert_authorised', 'pl_cert_issued', 'pl_cert_student', 'pl_collapse', 'pl_concept_imagehint',
        'pl_concept_required', 'pl_conceptnote', 'pl_conceptnote_img_credits', 'pl_conceptnote_img_ownai',
        'pl_conceptnote_text_credits', 'pl_conceptnote_text_ownai', 'pl_continuewithout', 'pl_creditstogenerate',
        'pl_cx_example', 'pl_cx_instead', 'pl_cx_intro', 'pl_cx_keyconcept', 'pl_cx_mistake', 'pl_cx_practice',
        'pl_cx_protip', 'pl_cx_scenario', 'pl_cx_slide', 'pl_cx_summary', 'pl_expand', 'pl_extracted_concept',
        'pl_extracted_product', 'pl_extractfailed', 'pl_extracting', 'pl_failed', 'pl_field_title', 'pl_genconcept',
        'pl_generated_concept', 'pl_generated_product', 'pl_generating', 'pl_generating_concept',
        'pl_generating_product', 'pl_generatingconcept', 'pl_generatingslides', 'pl_generationfailed',
        'pl_generationfailed_short', 'pl_genimage_n', 'pl_genimages_done', 'pl_genimages_progress', 'pl_genslides',
        'pl_genvoiceover_n', 'pl_genvoiceovers', 'pl_imagetypes', 'pl_invalidjson', 'pl_invalidyoutube', 'pl_listen',
        'pl_listentocontinue', 'pl_narr_customerasks', 'pl_narr_pairwith', 'pl_narr_yourespond',
        'pl_narration_incomplete', 'pl_narration_incomplete_save', 'pl_narration_unavailable', 'pl_narrationempty',
        'pl_ncredits', 'pl_ncredits_images', 'pl_networkerror', 'pl_noimage', 'pl_noimageyet', 'pl_nothingtosave',
        'pl_optionletter', 'pl_ownai', 'pl_ownai_imagecredits', 'pl_ownai_short', 'pl_presstoplay', 'pl_prod_bestfit',
        'pl_prod_bundleidea', 'pl_prod_care', 'pl_prod_closingline', 'pl_prod_customer', 'pl_prod_customerstory',
        'pl_prod_discoverneeds', 'pl_prod_displaytip', 'pl_prod_exampleconversation', 'pl_prod_explaintoacustomer',
        'pl_prod_faq', 'pl_prod_howdoesitwork', 'pl_prod_howtorecommend', 'pl_prod_keybenefits',
        'pl_prod_keytalkingpoint', 'pl_prod_matchbenefits', 'pl_prod_objections', 'pl_prod_pairwith',
        'pl_prod_peaksellingperiod', 'pl_prod_productlife', 'pl_prod_productoverview', 'pl_prod_protip',
        'pl_prod_seasonaluse', 'pl_prod_solution', 'pl_prod_staffpitch', 'pl_prod_staffreminder', 'pl_prod_stafftip',
        'pl_prod_stafftips', 'pl_prod_troubleshooting', 'pl_prod_uniquesellingpoint', 'pl_prod_upsell',
        'pl_prod_upsellscript', 'pl_prod_usingit', 'pl_prod_vscompetition', 'pl_prod_whathow', 'pl_prod_whatisit',
        'pl_prod_whentoescalate', 'pl_prod_whoitsfor', 'pl_prod_you', 'pl_product_imagehint', 'pl_productname_required',
        'pl_questionn', 'pl_quiz_correct', 'pl_quiz_correctansweris', 'pl_quiz_counter', 'pl_quiz_retrycounter',
        'pl_quiz_scorebadge', 'pl_quizaudio_blocked', 'pl_quizaudio_genfailed', 'pl_quizaudio_noplay',
        'pl_quizaudio_nostart', 'pl_quizaudio_reqfailed', 'pl_quizaudio_unavailable', 'pl_quizaudio_unfinished',
        'pl_quizaudio_unreadable', 'pl_quizretryconfirm', 'pl_quizshort', 'pl_requestfailed', 'pl_res_close',
        'pl_res_close_msg', 'pl_res_notyet', 'pl_res_notyet_msg', 'pl_res_passed', 'pl_res_passed_msg',
        'pl_res_passmark', 'pl_res_perfect', 'pl_res_perfect_msg', 'pl_res_retrymany', 'pl_res_retryone',
        'pl_retryconfirm', 'pl_retrynarration', 'pl_savefailed', 'pl_savepublish', 'pl_saving', 'pl_slide_n',
        'pl_slideimage', 'pl_slidetitle', 'pl_unknownerror', 'pl_uploadbelow', 'pl_uploadfailed', 'pl_vo_alldone',
        'pl_vodesc_credits', 'pl_vodesc_ownai', 'pl_voicecost_credits', 'pl_vofailed_many', 'pl_vofailed_one',
        'pl_voicecost_ownai', 'pl_voiceover_ownai', 'pl_voiceover_perslide', 'pl_voiceoveroff', 'voicelang_ar_xa',
        'voicelang_bg_bg', 'voicelang_bn_in', 'voicelang_ca_es', 'voicelang_cmn_cn', 'voicelang_cmn_tw',
        'voicelang_cs_cz', 'voicelang_da_dk', 'voicelang_de_de', 'voicelang_el_gr', 'voicelang_en_au',
        'voicelang_en_gb', 'voicelang_en_in', 'voicelang_en_us', 'voicelang_es_es', 'voicelang_es_us',
        'voicelang_et_ee', 'voicelang_fi_fi', 'voicelang_fil_ph', 'voicelang_fr_ca', 'voicelang_fr_fr',
        'voicelang_gu_in', 'voicelang_he_il', 'voicelang_hi_in', 'voicelang_hr_hr', 'voicelang_hu_hu',
        'voicelang_id_id', 'voicelang_is_is', 'voicelang_it_it', 'voicelang_ja_jp', 'voicelang_kn_in',
        'voicelang_ko_kr', 'voicelang_lt_lt', 'voicelang_lv_lv', 'voicelang_ml_in', 'voicelang_mr_in',
        'voicelang_ms_my', 'voicelang_nb_no', 'voicelang_nl_be', 'voicelang_nl_nl', 'voicelang_pa_in',
        'voicelang_pl_pl', 'voicelang_pt_br', 'voicelang_pt_pt', 'voicelang_ro_ro', 'voicelang_ru_ru',
        'voicelang_sk_sk', 'voicelang_sl_si', 'voicelang_sr_rs', 'voicelang_sv_se', 'voicelang_sw_ke',
        'voicelang_ta_in', 'voicelang_te_in', 'voicelang_th_th', 'voicelang_tr_tr', 'voicelang_uk_ua',
        'voicelang_ur_in', 'voicelang_vi_vn', 'voicelang_yue_hk', 'voicestyle_aoede', 'voicestyle_charon',
        'voicestyle_fenrir', 'voicestyle_kore', 'voicestyle_leda', 'voicestyle_orus', 'voicestyle_puck',
        'voicestyle_zephyr'
    ];

    // ── Init ────────────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} config
     */
    function init(config) {
        cfg = config || {};
        var requests = STRING_KEYS.map(function(key) {
            return {key: key, component: 'mod_productexplainer'};
        });
        Str.get_strings(requests).then(function(values) {
            STRING_KEYS.forEach(function(key, i) {
                loadedStrings[key] = values[i];
            });
            start();
            return null;
        }).catch(function() {
            start();
        });
    }

    /**
     * Draw the editor or the player once the language strings are loaded.
     */
    function start() {
        if (cfg.manifest) {
            try {
 manifest = JSON.parse(decodeURIComponent(cfg.manifest));
} catch (e) {
 manifest = null;
}
        }
        if (manifest && Array.isArray(manifest.slides)) {
            manifest.slides.forEach(function(slide) {
                if (slide.voiceoverUrl && typeof slide.generatedNarrationText !== 'string'
                        && typeof slide.narrationBaselineText !== 'string') {
                    // Unknown legacy recording source: grandfather unchanged activities,
                    // but detect deliberate edits from this point without claiming an exact source.
                    slide.narrationBaselineText = narration.resolve(slide);
                }
            });
        }

        var app = document.getElementById('pe-app');
        if (!app) {
 return;
}
        ['click', 'input', 'change', 'keydown', 'drop'].forEach(function(name) {
            app.addEventListener(name, function(e) {
                if (cfg.builderMode && generationRunning) {
                    e.preventDefault(); e.stopImmediatePropagation();
                }
            }, true);
        });

        // Hide the spinner placeholder.
        var loadingEl = document.getElementById('pe-loading');
        if (loadingEl) {
 loadingEl.style.display = 'none';
}

        if (cfg.builderMode) {
            renderBuilder(app);
        } else {
            renderPlayer(app);
        }
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // BUILDER — dual-route dispatcher
    // ─────────────────────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} app
     */
    function renderBuilder(app) {
        builderApp = app;
        // If we already have a saved manifest, jump straight into its mode (edit mode).
        if (manifest && manifest.slides && manifest.slides.length) {
            selectedMode = manifest.mode || 'product';
            if (selectedMode === 'concept') {
                renderConceptBuilder(app);
            } else {
                renderProductBuilder(app);
            }
            return;
        }
        renderRouteSelection(app);
    }

    /**
     *
     * @param {*} app
     */
    function renderRouteSelection(app) {
        builderApp = app;
        renderInto(app, 'player_routes', {}).then(function(shown) {
            if (!shown) {
                return shown;
            }
            document.getElementById('pe-route-product-btn').addEventListener('click', function() {
                selectedMode = 'product';
                renderProductBuilder(builderApp);
            });
            document.getElementById('pe-route-concept-btn').addEventListener('click', function() {
                selectedMode = 'concept';
                renderConceptBuilder(builderApp);
            });
            return shown;
        }).catch(Notification.exception);
    }

    /**
     * Context shared by both builder forms.
     *
     * @param {number} slidecount number of slides the voiceover cost is shown for
     * @param {string} imagehint how to change slide pictures
     * @returns {object}
     */
    function builderContext(slidecount, imagehint) {
        var style = selectedVoiceStyle || cfg.voiceStyle || 'Zephyr';
        return {
            editmode: !!(manifest && manifest.slides && manifest.slides.length),
            languages: VOICE_LANGUAGE_OPTIONS.map(function(code) {
                return {code: code, name: voiceLanguageName(code), selected: code === conceptSelectedLanguage};
            }),
            imagehint: imagehint,
            enablevoiceover: !!cfg.enableVoiceover,
            voicedesc: voPanelDesc(slidecount),
            voices: VOICE_STYLE_OPTIONS.map(function(name) {
                return {code: name, name: langStr('voicestyle_' + name.toLowerCase()), selected: name === style};
            })
        };
    }

    /**
     * Connect a builder form that has just been drawn.
     *
     * @param {Function} bindEvents binds the form's own controls
     */
    function builderDrawn(bindEvents) {
        var backBtn = document.getElementById('pe-back-to-route');
        if (backBtn) {
            backBtn.addEventListener('click', function() {
                renderRouteSelection(builderApp);
            });
        }
        bindEvents();
        if (manifest && manifest.slides && manifest.slides.length) {
            showBuilderSlides();
        }
    }

    /**
     *
     * @param {*} app
     */
    function renderProductBuilder(app) {
        builderApp = app;
        selectedMode = 'product';
        conceptSelectedLanguage = cfg.voiceLanguage || 'en-AU'; // Shared var; product route must initialise it
        renderInto(app, 'player_builder_product', Object.assign(builderContext(6, langStr('pl_product_imagehint')), {
            ownaitext: ownAi('text'),
            creditshint: langStr('pl_creditstogenerate', slideCredits(6)),
            voicehint: ownAi('voice') ? langStr('pl_voiceover_ownai') : langStr('pl_voiceover_perslide', VO_CREDITS_PER_SLIDE),
            generatelabel: langStr('pl_genslides', 6),
            generatecost: genCost(6)
        })).then(function(shown) {
            if (shown) {
                builderDrawn(bindBuilderEvents);
            }
            return shown;
        }).catch(Notification.exception);
    }

    // Voice style options for Chirp3-HD voices
    var VOICE_STYLE_OPTIONS = ['Kore', 'Aoede', 'Leda', 'Zephyr', 'Puck', 'Charon', 'Fenrir', 'Orus'];

    // Language options shared between concept builder and voiceover generation.
    var VOICE_LANGUAGE_OPTIONS = [
        'ar-XA', 'bn-IN', 'bg-BG', 'yue-HK', 'ca-ES', 'hr-HR', 'cs-CZ', 'da-DK', 'nl-BE', 'nl-NL', 'en-AU',
        'en-GB', 'en-IN', 'en-US', 'et-EE', 'fil-PH', 'fi-FI', 'fr-CA', 'fr-FR', 'de-DE', 'el-GR', 'gu-IN',
        'he-IL', 'hi-IN', 'hu-HU', 'is-IS', 'id-ID', 'it-IT', 'ja-JP', 'kn-IN', 'ko-KR', 'lv-LV', 'lt-LT',
        'ms-MY', 'ml-IN', 'cmn-CN', 'cmn-TW', 'mr-IN', 'nb-NO', 'pl-PL', 'pt-BR', 'pt-PT', 'pa-IN', 'ro-RO',
        'ru-RU', 'sr-RS', 'sk-SK', 'sl-SI', 'es-ES', 'es-US', 'sw-KE', 'sv-SE', 'ta-IN', 'te-IN', 'th-TH',
        'tr-TR', 'uk-UA', 'ur-IN', 'vi-VN'
    ];

    /**
     * Name of a content and voice language, from the language pack.
     *
     * @param {string} code language code such as en-AU
     * @returns {string}
     */
    function voiceLanguageName(code) {
        return langStr('voicelang_' + code.toLowerCase().replace('-', '_'));
    }

    // ── Concept Explainer slide-label translations ───────────────────────────────
    var CX_LABEL_MAP = {
        'th-TH': {slide: 'สไลด์', intro: 'บทนำ', scenario: 'สถานการณ์', keyconcept: 'แนวคิดหลัก', example: 'ตัวอย่างจริง', mistake: 'ข้อผิดพลาดทั่วไป', practice: 'แนวปฏิบัติที่ดี', summary: 'บทสรุป', instead: 'ทำสิ่งนี้แทน:', protip: 'เคล็ดลับ:'},
        'de-DE': {slide: 'Folie', intro: 'Einführung', scenario: 'Szenario', keyconcept: 'Schlüsselkonzept', example: 'Echtes Beispiel', mistake: 'Häufiger Fehler', practice: 'Beste Praxis', summary: 'Zusammenfassung', instead: 'Besser so:', protip: 'Profi-Tipp:'},
        'fr-FR': {slide: 'Diapositive', intro: 'Introduction', scenario: 'Scénario', keyconcept: 'Concept clé', example: 'Exemple réel', mistake: 'Erreur courante', practice: 'Bonne pratique', summary: 'Résumé', instead: 'Faites plutôt :', protip: 'Conseil pro :'},
        'fr-CA': {slide: 'Diapositive', intro: 'Introduction', scenario: 'Scénario', keyconcept: 'Concept clé', example: 'Exemple réel', mistake: 'Erreur courante', practice: 'Bonne pratique', summary: 'Résumé', instead: 'Faites plutôt :', protip: 'Conseil pro :'},
        'es-ES': {slide: 'Diapositiva', intro: 'Introducción', scenario: 'Escenario', keyconcept: 'Concepto clave', example: 'Ejemplo real', mistake: 'Error común', practice: 'Buena práctica', summary: 'Resumen', instead: 'Haz esto en cambio:', protip: 'Consejo profesional:'},
        'es-US': {slide: 'Diapositiva', intro: 'Introducción', scenario: 'Escenario', keyconcept: 'Concepto clave', example: 'Ejemplo real', mistake: 'Error común', practice: 'Buena práctica', summary: 'Resumen', instead: 'Haz esto en cambio:', protip: 'Consejo profesional:'},
        'ja-JP': {slide: 'スライド', intro: 'はじめに', scenario: 'シナリオ', keyconcept: 'キーコンセプト', example: '実例', mistake: 'よくある間違い', practice: 'ベストプラクティス', summary: 'まとめ', instead: 'こうしましょう:', protip: 'プロのヒント:'},
        'ko-KR': {slide: '슬라이드', intro: '소개', scenario: '시나리오', keyconcept: '핵심 개념', example: '실제 사례', mistake: '흔한 실수', practice: '모범 사례', summary: '요약', instead: '이렇게 하세요:', protip: '전문가 팁:'},
        'cmn-CN': {slide: '幻灯片', intro: '简介', scenario: '情景', keyconcept: '核心概念', example: '实际案例', mistake: '常见误区', practice: '最佳实践', summary: '总结', instead: '正确做法:', protip: '专业提示:'},
        'cmn-TW': {slide: '投影片', intro: '簡介', scenario: '情境', keyconcept: '核心概念', example: '實際案例', mistake: '常見錯誤', practice: '最佳實踐', summary: '總結', instead: '正確做法:', protip: '專業提示:'},
        'yue-HK': {slide: '投影片', intro: '簡介', scenario: '情境', keyconcept: '核心概念', example: '實際案例', mistake: '常見錯誤', practice: '最佳實踐', summary: '總結', instead: '正確做法:', protip: '專業提示:'},
        'id-ID': {slide: 'Slide', intro: 'Pendahuluan', scenario: 'Skenario', keyconcept: 'Konsep Utama', example: 'Contoh Nyata', mistake: 'Kesalahan Umum', practice: 'Praktik Terbaik', summary: 'Ringkasan', instead: 'Lakukan ini:', protip: 'Tips pro:'},
        'ms-MY': {slide: 'Slaid', intro: 'Pengenalan', scenario: 'Senario', keyconcept: 'Konsep Utama', example: 'Contoh Sebenar', mistake: 'Kesilapan Biasa', practice: 'Amalan Terbaik', summary: 'Ringkasan', instead: 'Buat ini pula:', protip: 'Petua pro:'},
        'vi-VN': {slide: 'Trang', intro: 'Giới thiệu', scenario: 'Tình huống', keyconcept: 'Khái niệm chính', example: 'Ví dụ thực tế', mistake: 'Lỗi thường gặp', practice: 'Thực hành tốt nhất', summary: 'Tóm tắt', instead: 'Hãy làm thế này:', protip: 'Mẹo chuyên nghiệp:'},
        'pt-BR': {slide: 'Slide', intro: 'Introdução', scenario: 'Cenário', keyconcept: 'Conceito-chave', example: 'Exemplo real', mistake: 'Erro comum', practice: 'Boa prática', summary: 'Resumo', instead: 'Faça isso:', protip: 'Dica profissional:'},
        'pt-PT': {slide: 'Diapositivo', intro: 'Introdução', scenario: 'Cenário', keyconcept: 'Conceito-chave', example: 'Exemplo real', mistake: 'Erro comum', practice: 'Boa prática', summary: 'Resumo', instead: 'Faça isto:', protip: 'Dica profissional:'},
        'it-IT': {slide: 'Diapositiva', intro: 'Introduzione', scenario: 'Scenario', keyconcept: 'Concetto chiave', example: 'Esempio reale', mistake: 'Errore comune', practice: 'Buona pratica', summary: 'Riepilogo', instead: 'Fai invece così:', protip: 'Consiglio pro:'},
        'ru-RU': {slide: 'Слайд', intro: 'Введение', scenario: 'Сценарий', keyconcept: 'Ключевая концепция', example: 'Реальный пример', mistake: 'Типичная ошибка', practice: 'Лучшие практики', summary: 'Резюме', instead: 'Сделайте так:', protip: 'Совет профессионала:'},
        'uk-UA': {slide: 'Слайд', intro: 'Вступ', scenario: 'Сценарій', keyconcept: 'Ключова концепція', example: 'Реальний приклад', mistake: 'Типова помилка', practice: 'Найкращі практики', summary: 'Резюме', instead: 'Зробіть так:', protip: 'Порада профессіонала:'},
        'hi-IN': {slide: 'स्लाइड', intro: 'परिचय', scenario: 'परिदृश्य', keyconcept: 'मुख्य अवधारणा', example: 'वास्तविक उदाहरण', mistake: 'सामान्य गलती', practice: 'सर्वोत्तम अभ्यास', summary: 'सारांश', instead: 'इसके बजाय करें:', protip: 'प्रो टिप:'},
        'ar-XA': {slide: 'شريحة', intro: 'مقدمة', scenario: 'سيناريو', keyconcept: 'المفهوم الرئيسي', example: 'مثال واقعي', mistake: 'خطأ شائع', practice: 'أفضل الممارسات', summary: 'ملخص', instead: 'افعل هذا:', protip: 'نصيحة:'},
        'nl-NL': {slide: 'Dia', intro: 'Inleiding', scenario: 'Scenario', keyconcept: 'Sleutelbegrip', example: 'Echt voorbeeld', mistake: 'Veelgemaakte fout', practice: 'Beste aanpak', summary: 'Samenvatting', instead: 'Doe dit:', protip: 'Pro tip:'},
        'nl-BE': {slide: 'Dia', intro: 'Inleiding', scenario: 'Scenario', keyconcept: 'Sleutelbegrip', example: 'Echt voorbeeld', mistake: 'Veelgemaakte fout', practice: 'Beste aanpak', summary: 'Samenvatting', instead: 'Doe dit:', protip: 'Pro tip:'},
        'pl-PL': {slide: 'Slajd', intro: 'Wprowadzenie', scenario: 'Scenariusz', keyconcept: 'Kluczowa koncepcja', example: 'Rzeczywisty przykład', mistake: 'Częsty błąd', practice: 'Najlepsza praktyka', summary: 'Podsumowanie', instead: 'Zrób to zamiast:', protip: 'Pro tip:'},
        'tr-TR': {slide: 'Slayt', intro: 'Giriş', scenario: 'Senaryo', keyconcept: 'Temel Kavram', example: 'Gerçek Örnek', mistake: 'Yaygın Hata', practice: 'En İyi Uygulama', summary: 'Özet', instead: 'Bunun yerine:', protip: 'Pro ipucu:'},
        'sv-SE': {slide: 'Bild', intro: 'Introduktion', scenario: 'Scenario', keyconcept: 'Nyckelkoncept', example: 'Verkligt exempel', mistake: 'Vanligt misstag', practice: 'Bästa praxis', summary: 'Sammanfattning', instead: 'Gör så här:', protip: 'Proffs-tips:'},
        'da-DK': {slide: 'Slide', intro: 'Introduktion', scenario: 'Scenarie', keyconcept: 'Nøglebegreb', example: 'Virkeligt eksempel', mistake: 'Typisk fejl', practice: 'Bedste praksis', summary: 'Resumé', instead: 'Gør dette i stedet:', protip: 'Pro tip:'},
        'nb-NO': {slide: 'Lysbilde', intro: 'Introduksjon', scenario: 'Scenario', keyconcept: 'Nøkkelbegrep', example: 'Virkelig eksempel', mistake: 'Vanlig feil', practice: 'Beste praksis', summary: 'Oppsummering', instead: 'Gjør dette i stedet:', protip: 'Pro tips:'},
        'fi-FI': {slide: 'Dia', intro: 'Johdanto', scenario: 'Skenaario', keyconcept: 'Avainkäsite', example: 'Todellinen esimerkki', mistake: 'Yleinen virhe', practice: 'Paras käytäntö', summary: 'Yhteenveto', instead: 'Tee tämä sen sijaan:', protip: 'Profsivinkki:'},
        'el-GR': {slide: 'Διαφάνεια', intro: 'Εισαγωγή', scenario: 'Σενάριο', keyconcept: 'Βασική Έννοια', example: 'Πραγματικό Παράδειγμα', mistake: 'Συνηθισμένο Λάθος', practice: 'Καλύτερη Πρακτική', summary: 'Περίληψη', instead: 'Κάντε αυτό:', protip: 'Επαγγελματική Συμβουλή:'},
        'cs-CZ': {slide: 'Snímek', intro: 'Úvod', scenario: 'Scénář', keyconcept: 'Klíčový koncept', example: 'Skutečný příklad', mistake: 'Běžná chyba', practice: 'Nejlepší praxe', summary: 'Shrnutí', instead: 'Udělejte to místo toho:', protip: 'Tip pro:'},
        'hu-HU': {slide: 'Dia', intro: 'Bevezetés', scenario: 'Forgatókönyv', keyconcept: 'Kulcsfogalom', example: 'Valódi példa', mistake: 'Gyakori hiba', practice: 'Legjobb gyakorlat', summary: 'Összefoglalás', instead: 'Tegye ezt helyette:', protip: 'Profi tipp:'},
        'ro-RO': {slide: 'Diapozitiv', intro: 'Introducere', scenario: 'Scenariu', keyconcept: 'Concept cheie', example: 'Exemplu real', mistake: 'Greșeală frecventă', practice: 'Bună practică', summary: 'Rezumat', instead: 'Faceți asta:', protip: 'Sfat pro:'},
        'fil-PH': {slide: 'Slide', intro: 'Panimula', scenario: 'Senaryo', keyconcept: 'Pangunahing Konsepto', example: 'Tunay na Halimbawa', mistake: 'Karaniwang Pagkakamali', practice: 'Pinakamainam na Gawi', summary: 'Buod', instead: 'Gawin ito:', protip: 'Pro tip:'},
        'sw-KE': {slide: 'Slaidi', intro: 'Utangulizi', scenario: 'Hali', keyconcept: 'Dhana Kuu', example: 'Mfano Halisi', mistake: 'Kosa la Kawaida', practice: 'Mazoea Bora', summary: 'Muhtasari', instead: 'Fanya hivi:', protip: 'Ushauri wa mtaalamu:'},
        'he-IL': {slide: 'שקופית', intro: 'מבוא', scenario: 'תרחיש', keyconcept: 'מושג מפתח', example: 'דוגמה מהחיים', mistake: 'טעות נפוצה', practice: 'שיטות עבודה מומלצות', summary: 'סיכום', instead: 'עשה זאת במקום:', protip: 'טיפ מקצועי:'},
        'bn-IN': {slide: 'স্লাইড', intro: 'ভূমিকা', scenario: 'পরিস্থিতি', keyconcept: 'মূল ধারণা', example: 'বাস্তব উদাহরণ', mistake: 'সাধারণ ভুল', practice: 'সেরা অনুশীলন', summary: 'সারাংশ', instead: 'পরিবর্তে এটি করুন:', protip: 'প্রো টিপ:'},
        'ta-IN': {slide: 'ஸ்லைடு', intro: 'அறிமுகம்', scenario: 'சூழ்நிலை', keyconcept: 'முக்கிய கருத்து', example: 'உண்மையான உதாரணம்', mistake: 'பொதுவான தவறு', practice: 'சிறந்த நடைமுறை', summary: 'சுருக்கம்', instead: 'இதை செய்யுங்கள்:', protip: 'நிபுணர் குறிப்பு:'},
    };

    /**
     *
     * @param {*} key
     */
    function cxLabel(key) {
        var lang = (cfg && cfg.voiceLanguage) || 'en-AU';
        var map = CX_LABEL_MAP[lang] || {};
        // Labels for languages without a fixed translation above come from the language pack.
        return map[key] !== undefined ? map[key] : langStr('pl_cx_' + key);
    }

    /**
     *
     * @param {*} app
     */
    function renderConceptBuilder(app) {
        builderApp = app;
        selectedMode = 'concept';
        conceptSelectedLanguage = cfg.voiceLanguage || 'en-AU';
        renderInto(app, 'player_builder_concept', Object.assign(builderContext(7, langStr('pl_concept_imagehint')), {
            costnote: conceptCostNote(),
            generatecost: conceptBadge()
        })).then(function(shown) {
            if (shown) {
                builderDrawn(bindConceptBuilderEvents);
            }
            return shown;
        }).catch(Notification.exception);
    }

    /**
     *
     */
    function bindBuilderEvents() {
        // File input change
        var fileInput = document.getElementById('pe-doc-file-input');
        if (fileInput) {
            fileInput.addEventListener('change', function() {
                if (this.files && this.files[0]) {
                    var f = this.files[0];
                    uploadedDocName = f.name;
                    var nameEl = document.getElementById('pe-doc-filename');
                    if (nameEl) {
 nameEl.textContent = f.name; nameEl.style.display = 'block';
}
                    extractDocumentFile(f);
                }
            });
        }

        // Language selector — keep conceptSelectedLanguage in sync (shared with voiceover generator)
        var langSelProd = document.getElementById('pe-product-language');
        if (langSelProd) {
            langSelProd.addEventListener('change', function() {
                conceptSelectedLanguage = this.value;
            });
        }

        // Slide count input — validate range and update live credit hint
        var countInput = document.getElementById('pe-slide-count');
        if (countInput) {
            countInput.addEventListener('input', function() {
                var val = parseInt(this.value, 10);
                if (isNaN(val) || val < 3) {
 val = 3;
}
                if (val > 20) {
 val = 20;
}
                selectedSlideCount = val;
                var btn = document.getElementById('pe-generate-btn');
                if (btn && !btn.disabled) {
 btn.innerHTML = genBtnLabel(selectedSlideCount);
}
                var voDesc = document.getElementById('pe-vo-panel-desc');
                if (voDesc) {
 voDesc.innerHTML = voPanelDesc(selectedSlideCount);
}
                var hint = document.getElementById('pe-slide-credits-hint');
                if (hint) {
 hint.textContent = langStr('pl_creditstogenerate', slideCredits(selectedSlideCount));
}
            });
        }

        // Quiz count input for product builder
        var quizCountInput = document.getElementById('pe-quiz-count');
        if (quizCountInput) {
            quizCountInput.addEventListener('input', function() {
                var val = parseInt(this.value, 10);
                if (isNaN(val) || val < 1) {
 val = 1;
}
                if (val > 10) {
 val = 10;
}
                selectedQuizCount = val;
            });
        }

        // Quiz count input for concept builder
        var conceptQuizCountInput = document.getElementById('pe-concept-quiz-count');
        if (conceptQuizCountInput) {
            conceptQuizCountInput.addEventListener('input', function() {
                var val = parseInt(this.value, 10);
                if (isNaN(val) || val < 1) {
 val = 1;
}
                if (val > 10) {
 val = 10;
}
                selectedQuizCount = val;
            });
        }

        // Generate button
        var genBtn = document.getElementById('pe-generate-btn');
        if (genBtn) {
 genBtn.addEventListener('click', handleGenerate);
}

        // Voice style selector in voiceover panel
        var voStyleSel = document.getElementById('pe-vo-voice-style');
        if (voStyleSel) {
            voStyleSel.addEventListener('change', function() {
                selectedVoiceStyle = this.value;
            });
        }

        // Voiceover button
        var voBtn = document.getElementById('pe-vo-btn');
        if (voBtn) {
 voBtn.addEventListener('click', handleGenerateAllVoiceovers);
}

        // Save button
        var saveBtn = document.getElementById('pe-save-btn');
        if (saveBtn) {
 saveBtn.addEventListener('click', handleSave);
}

        // Discard button
        var discardBtn = document.getElementById('pe-discard-btn');
        if (discardBtn) {
            discardBtn.addEventListener('click', function() {
                window.location.href = window.location.pathname + '?id=' + cfg.cmid;
            });
        }

        bindAddSlidePanel();
    }

    /**
     *
     */
    function bindConceptBuilderEvents() {
        var fileInput = document.getElementById('pe-concept-file-input');
        if (fileInput) {
            fileInput.addEventListener('change', function() {
                if (this.files && this.files[0]) {
                    var f = this.files[0];
                    conceptUploadedDocName = f.name;
                    var nameEl = document.getElementById('pe-concept-filename');
                    if (nameEl) {
 nameEl.textContent = f.name; nameEl.style.display = 'block';
}
                    extractConceptDocumentFile(f);
                }
            });
        }

        var langSel = document.getElementById('pe-concept-language');
        if (langSel) {
            langSel.addEventListener('change', function() {
                conceptSelectedLanguage = this.value;
            });
        }

        // Voice style selector in voiceover panel
        var voStyleSelC = document.getElementById('pe-vo-voice-style');
        if (voStyleSelC) {
            voStyleSelC.addEventListener('change', function() {
                selectedVoiceStyle = this.value;
            });
        }

        var genBtn = document.getElementById('pe-concept-generate-btn');
        if (genBtn) {
 genBtn.addEventListener('click', handleGenerateConcept);
}

        var voBtn = document.getElementById('pe-vo-btn');
        if (voBtn) {
 voBtn.addEventListener('click', handleGenerateAllVoiceovers);
}

        var saveBtn = document.getElementById('pe-save-btn');
        if (saveBtn) {
 saveBtn.addEventListener('click', handleSave);
}

        var discardBtn = document.getElementById('pe-discard-btn');
        if (discardBtn) {
            discardBtn.addEventListener('click', function() {
                window.location.href = window.location.pathname + '?id=' + cfg.cmid;
            });
        }

        bindAddSlidePanel();
    }

    /**
     *
     * @param {*} file
     */
    function extractDocumentFile(file) {
        var status = document.getElementById('pe-generate-status');
        if (status) {
 setStatus(status, 'info', langStr('pl_extracting'), false);
}

        var reader = new FileReader();
        reader.onload = function(e) {
            var b64 = e.target.result.split(',')[1];
            var mimeType = file.type || 'application/octet-stream';
            ajaxPost(cfg.ajaxUrl, {
                action: 'extract_document',
                sesskey: cfg.sesskey,
                cmid: cfg.cmid
            }, JSON.stringify({fileContent: b64, filename: file.name, mimeType: mimeType}), function(data) {
                if (data && data.success && data.text) {
                    uploadedDocContent = data.text;
                    if (status) {
                        setStatus(status, 'success', langStr('pl_extracted_product'), false);
                    }
                } else {
                    uploadedDocContent = '';
                    if (status) {
                        setStatus(status, 'error', langStr('pl_extractfailed', data && data.error ? data.error : langStr('pl_unknownerror')), false);
                    }
                }
            }, function(err) {
                if (status) {
 setStatus(status, 'error', langStr('pl_uploadfailed', err), false);
}
            });
        };
        reader.readAsDataURL(file);
    }

    /**
     *
     * @param {*} file
     */
    function extractConceptDocumentFile(file) {
        var status = document.getElementById('pe-concept-generate-status');
        if (status) {
 setStatus(status, 'info', langStr('pl_extracting'), false);
}

        var reader = new FileReader();
        reader.onload = function(e) {
            var b64 = e.target.result.split(',')[1];
            var mimeType = file.type || 'application/octet-stream';
            ajaxPost(cfg.ajaxUrl, {
                action: 'extract_document',
                sesskey: cfg.sesskey,
                cmid: cfg.cmid
            }, JSON.stringify({fileContent: b64, filename: file.name, mimeType: mimeType}), function(data) {
                if (data && data.success && data.text) {
                    conceptUploadedDocContent = data.text;
                    if (status) {
                        setStatus(status, 'success', langStr('pl_extracted_concept'), false);
                    }
                } else {
                    conceptUploadedDocContent = '';
                    if (status) {
                        setStatus(status, 'error', langStr('pl_extractfailed', data && data.error ? data.error : langStr('pl_unknownerror')), false);
                    }
                }
            }, function(err) {
                if (status) {
 setStatus(status, 'error', langStr('pl_uploadfailed', err), false);
}
            });
        };
        reader.readAsDataURL(file);
    }

    /**
     *
     */
    function handleGenerate() {
        if (generationRunning) {
 return;
}
        var productName = (document.getElementById('pe-product-name') || {}).value || '';
        productName = productName.trim();
        if (!productName) {
            showStatus('pe-generate-status', langStr('pl_productname_required'), 'error');
            return;
        }

        var pasteContent = (document.getElementById('pe-paste-content') || {}).value || '';
        var docContent = uploadedDocContent || pasteContent.trim();

        var btn = document.getElementById('pe-generate-btn');
        setGenerationRunning(true);
        if (btn) {
 btn.disabled = true; btn.innerHTML = spinner() + langStr('pl_generatingslides');
}
        showStatus('pe-generate-status', langStr('pl_generating_product', selectedSlideCount), 'info');

        ajaxPost(cfg.ajaxUrl, {
            action: 'generate_slides',
            sesskey: cfg.sesskey,
            cmid: cfg.cmid
        }, JSON.stringify({productName: productName, documentContent: docContent, slideCount: selectedSlideCount, quizCount: selectedQuizCount, voiceLanguage: conceptSelectedLanguage}), function(data) {
            if (btn) {
 btn.disabled = false; btn.innerHTML = genBtnLabel(selectedSlideCount);
}
            if (data && data.success && data.manifest) {
                manifest = data.manifest;
                manifest.mode = 'product';
                var qWarn = reconcileQuizCount(manifest, selectedQuizCount);
                var voDesc = document.getElementById('pe-vo-panel-desc');
                if (voDesc) {
 voDesc.innerHTML = voPanelDesc(selectedSlideCount);
}
                showStatus('pe-generate-status', langStr('pl_generated_product') + qWarn, 'success');
                showBuilderSlides();
                generateConceptImages();
            } else {
                setGenerationRunning(false);
                showStatus('pe-generate-status', langStr('pl_generationfailed', data && data.error ? data.error : langStr('pl_unknownerror')), 'error');
            }
        }, function(err) {
            if (btn) {
 btn.disabled = false; btn.innerHTML = genBtnLabel(selectedSlideCount);
}
            setGenerationRunning(false);
            showStatus('pe-generate-status', langStr('pl_requestfailed', err), 'error');
        });
    }

    /**
     *
     */
    function handleGenerateConcept() {
        if (generationRunning) {
 return;
}
        var conceptName = ((document.getElementById('pe-concept-name') || {}).value || '').trim();
        var conceptContext = ((document.getElementById('pe-concept-context') || {}).value || '').trim();
        var learnerRole = ((document.getElementById('pe-concept-role') || {}).value || '').trim();
        var objective = ((document.getElementById('pe-concept-objective') || {}).value || '').trim();

        if (!conceptName || !conceptContext || !learnerRole) {
            showStatus('pe-concept-generate-status', langStr('pl_concept_required'), 'error');
            return;
        }

        var pasteContent = ((document.getElementById('pe-concept-paste') || {}).value || '').trim();
        var ownContent = conceptUploadedDocContent || pasteContent;

        var btn = document.getElementById('pe-concept-generate-btn');
        setGenerationRunning(true);
        if (btn) {
 btn.disabled = true; btn.innerHTML = spinner() + langStr('pl_generatingconcept');
}
        showStatus('pe-concept-generate-status', langStr('pl_generating_concept'), 'info');

        ajaxPost(cfg.ajaxUrl, {
            action: 'generate_concept',
            sesskey: cfg.sesskey,
            cmid: cfg.cmid
        }, JSON.stringify({
            conceptName: conceptName,
            context: conceptContext,
            learnerRole: learnerRole,
            learningObjective: objective,
            ownContent: ownContent,
            voiceLanguage: conceptSelectedLanguage,
            quizCount: selectedQuizCount
        }), function(data) {
            if (btn) {
 btn.disabled = false; btn.innerHTML = icon('sparkles') + langStr('pl_genconcept') + ' <span class="pe-credit-badge">' + conceptBadge() + '</span>';
}
            if (data && data.success && data.manifest) {
                manifest = data.manifest;
                manifest.mode = 'concept';
                var qWarn = reconcileQuizCount(manifest, selectedQuizCount);
                showStatus('pe-concept-generate-status', langStr('pl_generated_concept') + qWarn, 'success');
                showBuilderSlides();
                generateConceptImages();
            } else {
                setGenerationRunning(false);
                showStatus('pe-concept-generate-status', langStr('pl_generationfailed', data && data.error ? data.error : langStr('pl_unknownerror')), 'error');
            }
        }, function(err) {
            if (btn) {
 btn.disabled = false; btn.innerHTML = icon('sparkles') + langStr('pl_genconcept') + ' <span class="pe-credit-badge">' + conceptBadge() + '</span>';
}
            setGenerationRunning(false);
            showStatus('pe-concept-generate-status', langStr('pl_requestfailed', err), 'error');
        });
    }

    /**
     * Context for the player_slide_image template in the slide editor.
     *
     * @param {number} slideIdx slide index
     * @param {object} picture values that differ from an empty column with the teacher's buttons
     * @returns {object}
     */
    function slideImageContext(slideIdx, picture) {
        var slide = manifest && manifest.slides && manifest.slides[slideIdx];
        return Object.assign({
            idx: slideIdx,
            imageurl: '',
            imagealt: langStr('pl_slideimage'),
            imagestyle: '',
            imageloading: false,
            imageerror: '',
            imageempty: '',
            overlay: true,
            changeonly: false,
            hasprompt: !!(slide && slide.imagePrompt),
            regencost: ownAi('image') ? langStr('pl_ownai_short') : langStr('pl_ncredits', 2)
        }, picture);
    }

    /**
     * Show a newly made picture in a slide's picture column.
     *
     * @param {HTMLElement} el the picture column
     * @param {number} slideIdx slide index
     * @param {string} url picture address
     */
    function showNewImage(el, slideIdx, url) {
        renderInto(el, 'player_slide_image', slideImageContext(slideIdx, {
            imageurl: url,
            imagestyle: 'max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain;'
        }));
    }

    /**
     *
     * @param {*} url
     */
    function youtubeEmbedUrl(url) {
        if (!url) {
 return '';
}
        var m;
        if ((m = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/))) {
 return 'https://www.youtube.com/embed/' + m[1] + '?rel=0';
}
        if ((m = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/))) {
 return 'https://www.youtube.com/embed/' + m[1] + '?rel=0';
}
        if ((m = url.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/))) {
 return 'https://www.youtube.com/embed/' + m[1] + '?rel=0';
}
        if ((m = url.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/))) {
 return 'https://www.youtube.com/embed/' + m[1] + '?rel=0';
}
        return ''; // Not a recognised YouTube URL
    }

    /**
     *
     */
    function generateConceptImages() {
        if (!manifest || !manifest.slides || !manifest.slides.length) {
 return;
}
        var slides = manifest.slides;
        var total = slides.length;
        var idx = 0;

        var progressEl = document.getElementById('pe-concept-image-progress');
        if (progressEl) {
            progressEl.style.display = 'block';
            setStatus(progressEl, 'info', langStr('pl_genimages_progress', {done: 0, total: total}), true);
        }

        /**
         *
         */
        function doNext() {
            if (idx >= total) {
                setGenerationRunning(false);
                if (progressEl) {
                    setStatus(progressEl, 'success', langStr('pl_genimages_done', total), false);
                    setTimeout(function() {
 if (progressEl) {
 progressEl.style.display = 'none';
}
}, 4000);
                }
                return;
            }
            var slide = slides[idx];
            var imagePrompt = slide.imagePrompt || '';
            if (!imagePrompt || slide.imageUrl) {
                idx++;
                doNext();
                return;
            }

            if (progressEl) {
                setStatus(progressEl, 'info', langStr('pl_genimage_n', {n: idx + 1, total: total}), true);
            }

            var currentIdx = idx;
            ajaxPost(cfg.ajaxUrl, {
                action: 'generate_concept_image',
                sesskey: cfg.sesskey,
                cmid: cfg.cmid
            }, JSON.stringify({slideIndex: currentIdx, imagePrompt: imagePrompt}), function(data) {
                if (data && data.success && data.imageUrl) {
                    slides[currentIdx].imageUrl = data.imageUrl;
                    var imgContainer = document.getElementById('pe-slide-img-' + currentIdx);
                    if (imgContainer) {
                        imgContainer.className = 'pe-slide-image-col';
                        showNewImage(imgContainer, currentIdx, data.imageUrl);
                    }
                }
                idx++;
                doNext();
            }, function() {
                idx++;
                doNext();
            });
        }
        doNext();
    }

    /**
     *
     */
    function narrationEditorContext() {
        return {
            ownaivoice: ownAi('voice'),
            slides: manifest.slides.map(function(slide, i) {
                return {
                    idx: i,
                    label: langStr('pl_slidetitle', {n: i + 1, title: txt(slide.title)}),
                    text: buildVoiceoverText(slide),
                    state: narration.incomplete(slide) ? langStr('pl_narration_incomplete') : '',
                    omitted: !!slide.narrationOmitted
                };
            })
        };
    }

    /**
     *
     */
    function bindNarrationEditorEvents() {
        var toggleBtn = document.getElementById('pe-narration-toggle-btn');
        var body = document.getElementById('pe-narration-body');
        var chevUp = '<svg viewBox="0 0 24 24" width="16" height="16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" fill="none"><polyline points="18 15 12 9 6 15"/></svg>';
        var chevDown = '<svg viewBox="0 0 24 24" width="16" height="16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" fill="none"><polyline points="6 9 12 15 18 9"/></svg>';
        if (toggleBtn && body) {
            toggleBtn.addEventListener('click', function() {
                var isOpen = body.style.display !== 'none';
                body.style.display = isOpen ? 'none' : 'block';
                toggleBtn.innerHTML = isOpen ? chevDown + '<span>' + langStr('pl_expand') + '</span>' : chevUp + '<span>' + langStr('pl_collapse') + '</span>';
            });
        }
        // Bind textarea changes → update manifest voiceoverText in real time
        var narrationEl = document.getElementById('pe-narration-editor');
        if (!narrationEl) {
 return;
}
        var textareas = narrationEl.querySelectorAll('.pe-narration-ta');
        for (var i = 0; i < textareas.length; i++) {
            // eslint-disable-next-line no-loop-func
            (function(ta) {
                ta.addEventListener('input', function() {
                    var idx = parseInt(ta.getAttribute('data-narration-idx'), 10);
                    if (!isNaN(idx) && manifest && manifest.slides && manifest.slides[idx]) {
                        if (generationRunning) {
 return;
}
                        manifest.slides[idx].narrationMode = 'override';
                        manifest.slides[idx].narrationOverride = ta.value;
                        refreshNarrationState(idx);
                    }
                });
            })(textareas[i]);
        }
        narrationEl.querySelectorAll('[data-narration-auto]').forEach(function(btn) {
            btn.addEventListener('click', function() {
                if (generationRunning) {
 return;
}
                var idx = Number(btn.getAttribute('data-narration-auto'));
                manifest.slides[idx].narrationMode = 'auto';
                narrationEl.querySelector('[data-narration-idx="' + idx + '"]').value = buildVoiceoverText(manifest.slides[idx]);
                refreshNarrationState(idx);
            });
        });
        narrationEl.querySelectorAll('[data-narration-omit]').forEach(function(cb) {
            cb.addEventListener('change', function() {
                if (generationRunning) {
 return;
}
                manifest.slides[Number(cb.getAttribute('data-narration-omit'))].narrationOmitted = cb.checked;
            });
        });
    }
    /**
     *
     * @param {*} idx
     */
    function refreshNarrationState(idx) {
        var el = document.getElementById('pe-narration-state-' + idx);
        if (el) {
 el.textContent = narration.incomplete(manifest.slides[idx])
            ? langStr('pl_narration_incomplete') : '';
}
    }

    // ── Slide text editor (builder view) ──────────────────────────────────────
    // FIX-SLIDE-TEXT-EDIT (v1.0.115): the on-screen text of every slide is editable
    // here whether or not voiceover is enabled. Fields come from the narration
    // module's per-type field map, which lists exactly what each renderer displays,
    // so the editor, the slide and the auto narration script stay in step.
    var SLIDE_TEXT_SKIP = /url|prompt|icon|color|colour|voiceover|narration|^_|class|mustWatch/i;

    /**
     *
     * @param {*} key
     */
    function humaniseKey(key) {
        return String(key).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ')
            .replace(/^./, function(c) {
 return c.toUpperCase();
});
    }

    /**
     *
     * @param {*} slide
     */
    function collectSlideTextFields(slide) {
        var out = [];
        if (typeof slide.title === 'string') {
 out.push({path: ['title'], label: langStr('pl_field_title'), value: slide.title});
}
        if (slide.type === 'pe-video-slide' || slide.type === 'pe-image-slide') {
 return out;
}
        var c = slide.content;
        /**
         *
         * @param {*} value
         * @param {*} path
         * @param {*} label
         * @param {*} key
         * @param {*} depth
         */
        function walk(value, path, label, key, depth) {
            // eslint-disable-next-line no-eq-null
            if (depth > 6 || value == null) {
 return;
}
            if (typeof value === 'string' || typeof value === 'number') {
                out.push({path: path, label: label, value: String(value)});
                return;
            }
            if (Array.isArray(value)) {
                value.forEach(function(v, i) {
 walk(v, path.concat([i]), label + ' ' + (i + 1), key, depth + 1);
});
                return;
            }
            if (typeof value === 'object') {
                var keys = narration.nested[key] ? narration.nested[key].split(' ')
                    : Object.keys(value).filter(function(k) {
 return !SLIDE_TEXT_SKIP.test(k);
});
                keys.forEach(function(k) {
                    if (value[k] === undefined) {
 return;
}
                    walk(value[k], path.concat([k]), label + ' · ' + humaniseKey(k), k, depth + 1);
                });
            }
        }
        // eslint-disable-next-line no-nested-ternary
        var keys = Object.prototype.hasOwnProperty.call(narration.fields, slide.type)
            ? narration.fields[slide.type].split(' ').filter(Boolean)
            : (c && typeof c === 'object' ? Object.keys(c).filter(function(k) {
 return !SLIDE_TEXT_SKIP.test(k);
}) : []);
        keys.forEach(function(k) {
            if (c && c[k] !== undefined) {
 walk(c[k], ['content', k], humaniseKey(k), k, 0);
} else if (k === 'productName' && typeof slide[k] === 'string') {
 walk(slide[k], [k], humaniseKey(k), k, 0);
}
        });
        return out;
    }

    /**
     *
     * @param {*} obj
     * @param {*} path
     * @param {*} value
     */
    function setAtPath(obj, path, value) {
        var o = obj;
        for (var i = 0; i < path.length - 1; i++) {
            // eslint-disable-next-line no-eq-null
            if (o == null) {
 return;
}
            o = o[path[i]];
        }
        // eslint-disable-next-line no-eq-null
        if (o == null) {
 return;
}
        var last = path[path.length - 1];
        o[last] = (typeof o[last] === 'number' && value.trim() !== '' && !isNaN(Number(value))) ? Number(value) : value;
    }

    /**
     *
     */
    function slideTextEditorContext() {
        var settingsUrl = (cfg.ajaxUrl || '').replace(/\/mod\/productexplainer\/ajax\.php.*$/, '/course/modedit.php?update=' + encodeURIComponent(cfg.cmid));
        return {
            voiceoveroff: cfg.enableVoiceover ? false : langStr('pl_voiceoveroff', escHtml(settingsUrl)),
            slides: manifest.slides.map(function(slide, i) {
                var fields = collectSlideTextFields(slide || {});
                return {
                    idx: i,
                    label: langStr('pl_slidetitle', {n: i + 1, title: txt(slide && slide.title)}),
                    nofields: !fields.length,
                    fields: fields.map(function(f, j) {
                        return {
                            fieldid: 'pe-slidetext-' + i + '-' + j,
                            name: f.label,
                            rows: Math.min(8, Math.max(1, Math.ceil(f.value.length / 90))),
                            path: JSON.stringify(f.path),
                            value: f.value
                        };
                    })
                };
            })
        };
    }

    /**
     *
     * @param {*} idx
     */
    function refreshBuilderPreviewKeepingSlide(idx) {
        var playerArea = document.getElementById('pe-builder-player-area');
        if (!playerArea || !manifest) {
            return;
        }
        renderPlayerHTML(playerArea, true).then(function(shown) {
            if (shown && idx > 0 && idx < manifest.slides.length) {
                currentSlide = idx;
                showSlide(idx, manifest.slides.length, false);
            }
            return shown;
        }).catch(Notification.exception);
    }

    /**
     *
     */
    function bindSlideTextEditorEvents() {
        var toggleBtn = document.getElementById('pe-slidetext-toggle-btn');
        var body = document.getElementById('pe-slidetext-body');
        var chevUp = '<svg viewBox="0 0 24 24" width="16" height="16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" fill="none"><polyline points="18 15 12 9 6 15"/></svg>';
        var chevDown = '<svg viewBox="0 0 24 24" width="16" height="16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" fill="none"><polyline points="6 9 12 15 18 9"/></svg>';
        if (toggleBtn && body) {
            toggleBtn.addEventListener('click', function() {
                var isOpen = body.style.display !== 'none';
                body.style.display = isOpen ? 'none' : 'block';
                toggleBtn.innerHTML = isOpen ? chevDown + '<span>' + langStr('pl_expand') + '</span>' : chevUp + '<span>' + langStr('pl_collapse') + '</span>';
            });
        }
        var root = document.getElementById('pe-slidetext-editor');
        if (!root) {
 return;
}
        root.querySelectorAll('.pe-slidetext-ta').forEach(function(ta) {
            var idx = parseInt(ta.getAttribute('data-slide'), 10);
            var path;
            try {
 path = JSON.parse(ta.getAttribute('data-path'));
} catch (e) {
 path = null;
}
            if (isNaN(idx) || !Array.isArray(path)) {
 return;
}
            ta.addEventListener('input', function() {
                if (generationRunning || !manifest || !manifest.slides[idx]) {
 return;
}
                setAtPath(manifest.slides[idx], path, ta.value);
                // Keep an auto-mode narration script in step with the slide text.
                var nta = document.querySelector('#pe-narration-editor [data-narration-idx="' + idx + '"]');
                if (nta && manifest.slides[idx].narrationMode !== 'override') {
 nta.value = buildVoiceoverText(manifest.slides[idx]);
}
                refreshNarrationState(idx);
            });
            ta.addEventListener('change', function() {
                if (generationRunning) {
 return;
}
                refreshBuilderPreviewKeepingSlide(idx);
            });
        });
    }

    // ── Quiz editor (builder view) ────────────────────────────────────────────

    /**
     *
     */
    function quizEditorContext() {
        var letters = ['A', 'B', 'C', 'D'];
        return {
            questions: manifest.quizQuestions.map(function(q, qi) {
                return {
                    qi: qi,
                    label: langStr('pl_questionn', qi + 1),
                    question: txt(q.question),
                    explanation: txt(q.explanation),
                    options: letters.map(function(letter, oi) {
                        return {
                            oi: oi,
                            letter: letter,
                            correct: q.correctAnswer === oi,
                            value: txt(q.options && q.options[oi]),
                            placeholder: langStr('pl_optionletter', letter)
                        };
                    })
                };
            })
        };
    }

    /**
     *
     */
    function bindQuizEditorEvents() {
        var toggleBtn = document.getElementById('pe-quiz-editor-toggle');
        var body = document.getElementById('pe-quiz-editor-body');
        var chevUp = '<svg viewBox="0 0 24 24" width="16" height="16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" fill="none"><polyline points="18 15 12 9 6 15"/></svg>';
        var chevDown = '<svg viewBox="0 0 24 24" width="16" height="16" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor" fill="none"><polyline points="6 9 12 15 18 9"/></svg>';
        if (toggleBtn && body) {
            toggleBtn.addEventListener('click', function() {
                var isOpen = body.style.display !== 'none';
                body.style.display = isOpen ? 'none' : 'block';
                toggleBtn.innerHTML = isOpen ? chevDown + '<span>' + langStr('pl_expand') + '</span>' : chevUp + '<span>' + langStr('pl_collapse') + '</span>';
            });
        }
        var quizEl = document.getElementById('pe-quiz-editor');
        if (!quizEl) {
 return;
}

        // Question text
        var qTexts = quizEl.querySelectorAll('.pe-quiz-edit-qtext');
        for (var t = 0; t < qTexts.length; t++) {
            // eslint-disable-next-line no-loop-func
            (function(el) {
                el.addEventListener('input', function() {
                    var qi = parseInt(el.getAttribute('data-qi'), 10);
                    if (!isNaN(qi) && manifest && manifest.quizQuestions && manifest.quizQuestions[qi]) {
                        manifest.quizQuestions[qi].question = el.value;
                    }
                });
            })(qTexts[t]);
        }

        // Option text inputs
        var optInputs = quizEl.querySelectorAll('.pe-quiz-edit-optinput');
        for (var oi = 0; oi < optInputs.length; oi++) {
            // eslint-disable-next-line no-loop-func
            (function(el) {
                el.addEventListener('input', function() {
                    var qi = parseInt(el.getAttribute('data-qi'), 10);
                    var idx = parseInt(el.getAttribute('data-oi'), 10);
                    if (!isNaN(qi) && !isNaN(idx) && manifest && manifest.quizQuestions && manifest.quizQuestions[qi]) {
                        if (!manifest.quizQuestions[qi].options) {
 manifest.quizQuestions[qi].options = ['', '', '', ''];
}
                        manifest.quizQuestions[qi].options[idx] = el.value;
                    }
                });
            })(optInputs[oi]);
        }

        // Correct answer radios — also update letter highlight
        var radios = quizEl.querySelectorAll('.pe-quiz-edit-correct');
        for (var ri = 0; ri < radios.length; ri++) {
            // eslint-disable-next-line no-loop-func
            (function(el) {
                el.addEventListener('change', function() {
                    if (!el.checked) {
 return;
}
                    var qi = parseInt(el.getAttribute('data-qi'), 10);
                    var idx = parseInt(el.getAttribute('data-oi'), 10);
                    if (!isNaN(qi) && !isNaN(idx) && manifest && manifest.quizQuestions && manifest.quizQuestions[qi]) {
                        manifest.quizQuestions[qi].correctAnswer = idx;
                    }
                    // Update letter highlight for this question's rows
                    // eslint-disable-next-line no-unused-vars
                    var rows = quizEl.querySelectorAll('[data-qi="' + qi + '"].pe-quiz-edit-letter, [data-qi="' + qi + '"]');
                    // eslint-disable-next-line no-unused-vars
                    var letters = quizEl.querySelectorAll('.pe-quiz-edit-opt-row [data-qi="' + qi + '"]');
                    // Re-highlight letters
                    var allLetters = quizEl.querySelectorAll('.pe-quiz-edit-letter');
                    for (var li = 0; li < allLetters.length; li++) {
                        var letter = allLetters[li];
                        var lqi = letter.getAttribute('data-qi');
                        var loi = letter.getAttribute('data-oi');
                        if (lqi === String(qi)) {
                            if (parseInt(loi, 10) === idx) {
                                letter.classList.add('pe-quiz-edit-letter-correct');
                            } else {
                                letter.classList.remove('pe-quiz-edit-letter-correct');
                            }
                        }
                    }
                });
            })(radios[ri]);
        }

        // Feedback / explanation textareas
        var feedbacks = quizEl.querySelectorAll('.pe-quiz-edit-feedback');
        for (var fi = 0; fi < feedbacks.length; fi++) {
            // eslint-disable-next-line no-loop-func
            (function(el) {
                el.addEventListener('input', function() {
                    var qi = parseInt(el.getAttribute('data-qi'), 10);
                    if (!isNaN(qi) && manifest && manifest.quizQuestions && manifest.quizQuestions[qi]) {
                        manifest.quizQuestions[qi].explanation = el.value;
                    }
                });
            })(feedbacks[fi]);
        }
    }

    // ── Custom slide renderers ────────────────────────────────────────────────

    // Binds all events for the add-slide panel — call once after DOM is built.
    /**
     *
     */
    function bindAddSlidePanel() {
        var panel = document.getElementById('pe-add-slide-panel');
        if (!panel) {
 return;
}

        /**
         *
         */
        function hideAllForms() {
            var vf = document.getElementById('pe-add-video-form');
            var imf = document.getElementById('pe-add-image-form');
            if (vf) {
 vf.style.display = 'none';
}
            if (imf) {
 imf.style.display = 'none';
}
        }

        var showVideo = document.getElementById('pe-show-add-video');
        var showImage = document.getElementById('pe-show-add-image');
        if (showVideo) {
            showVideo.addEventListener('click', function() {
                var vf = document.getElementById('pe-add-video-form');
                // eslint-disable-next-line no-unused-vars
                var imf = document.getElementById('pe-add-image-form');
                var isOpen = vf && vf.style.display !== 'none';
                hideAllForms();
                if (!isOpen && vf) {
 vf.style.display = 'block';
}
            });
        }
        if (showImage) {
            showImage.addEventListener('click', function() {
                // eslint-disable-next-line no-unused-vars
                var vf = document.getElementById('pe-add-video-form');
                var imf = document.getElementById('pe-add-image-form');
                var isOpen = imf && imf.style.display !== 'none';
                hideAllForms();
                if (!isOpen && imf) {
 imf.style.display = 'block';
}
            });
        }

        var cancelVideo = document.getElementById('pe-add-video-cancel');
        if (cancelVideo) {
 cancelVideo.addEventListener('click', hideAllForms);
}

        var cancelImage = document.getElementById('pe-add-image-cancel');
        if (cancelImage) {
 cancelImage.addEventListener('click', function() {
            hideAllForms();
            addImagePendingFile = null;
            var fn = document.getElementById('pe-add-image-filename');
            if (fn) {
 fn.textContent = '';
}
        });
}

        // File picker for image slide
        var addImageFileInput = document.getElementById('pe-add-image-file');
        if (addImageFileInput) {
            addImageFileInput.addEventListener('change', function() {
                if (this.files && this.files[0]) {
                    addImagePendingFile = this.files[0];
                    var fn = document.getElementById('pe-add-image-filename');
                    if (fn) {
 fn.textContent = this.files[0].name;
}
                }
            });
        }

        // Confirm: add video slide
        var confirmVideo = document.getElementById('pe-add-video-confirm');
        if (confirmVideo) {
            confirmVideo.addEventListener('click', function() {
                var urlEl = document.getElementById('pe-add-video-url');
                var titleEl = document.getElementById('pe-add-video-title');
                var url = urlEl ? urlEl.value.trim() : '';
                if (!url) {
                    if (urlEl) {
 urlEl.focus(); urlEl.style.outline = '2px solid #ef4444';
}
                    return;
                }
                if (urlEl) {
 urlEl.style.outline = '';
}
                var embedUrl = youtubeEmbedUrl(url);
                if (!embedUrl) {
                    if (urlEl) {
 urlEl.focus(); urlEl.style.outline = '2px solid #ef4444';
}
                    // eslint-disable-next-line no-alert
                    alert(langStr('pl_invalidyoutube'));
                    return;
                }
                var title = titleEl ? titleEl.value.trim() : '';
                var mustWatchEl = document.getElementById('pe-add-video-mustwatch');
                var mustWatchVal = mustWatchEl ? mustWatchEl.checked : false;
                var insertAtV = currentSlide + 1;
                var shiftedV = {};
                Object.keys(pendingImageUploads).forEach(function(k) {
                    var ki = parseInt(k, 10);
                    shiftedV[ki >= insertAtV ? ki + 1 : ki] = pendingImageUploads[ki];
                });
                pendingImageUploads = shiftedV;
                manifest.slides.splice(insertAtV, 0, {type: 'pe-video-slide', title: title, videoUrl: url, isCustom: true, mustWatchVideo: mustWatchVal});
                currentSlide = insertAtV;
                if (urlEl) {
 urlEl.value = '';
}
                if (titleEl) {
 titleEl.value = '';
}
                hideAllForms();
                showBuilderSlides();
            });
        }

        // Confirm: add image slide
        var confirmImage = document.getElementById('pe-add-image-confirm');
        if (confirmImage) {
            confirmImage.addEventListener('click', function() {
                var titleEl = document.getElementById('pe-add-image-title');
                var title = titleEl ? titleEl.value.trim() : '';
                var insertAtI = currentSlide + 1;
                var shiftedI = {};
                Object.keys(pendingImageUploads).forEach(function(k) {
                    var ki = parseInt(k, 10);
                    shiftedI[ki >= insertAtI ? ki + 1 : ki] = pendingImageUploads[ki];
                });
                pendingImageUploads = shiftedI;
                manifest.slides.splice(insertAtI, 0, {type: 'pe-image-slide', title: title, imageUrl: null, isCustom: true});
                var capturedFile = addImagePendingFile;
                addImagePendingFile = null;
                currentSlide = insertAtI;
                if (titleEl) {
 titleEl.value = '';
}
                var fn = document.getElementById('pe-add-image-filename');
                if (fn) {
 fn.textContent = '';
}
                hideAllForms();
                showBuilderSlides().then(function() {
                    // Auto-apply pre-selected image immediately — shows blob preview without re-upload
                    if (capturedFile) {
                        handleSlideImageUpload(insertAtI, capturedFile);
                    }
                    return null;
                }).catch(Notification.exception);
            });
        }
    }

    /**
     *
     */
    function updateVideoBuilderBar() {
        var bar = document.getElementById('pe-video-builder-bar');
        if (!bar) {
 return;
}
        var slide = manifest && manifest.slides && manifest.slides[currentSlide];
        if (!slide || slide.type !== 'pe-video-slide') {
            // Also cancels a render that has not finished.
            renderTokens.set(bar, (renderTokens.get(bar) || 0) + 1);
            bar.style.display = 'none';
            return;
        }
        // Inline edit panel — always visible when on a video slide in builder mode
        renderInto(bar, 'player_videobar', {
            idx: currentSlide,
            title: txt(slide.title),
            videourl: txt(slide.videoUrl),
            mustwatch: !!slide.mustWatchVideo
        }).then(function(shown) {
            if (shown) {
                bar.style.display = 'flex';
            }
            return shown;
        }).catch(Notification.exception);
    }

    /**
     *
     */
    function showBuilderSlides() {
        var renders = [];
        /**
         * Show one of the editors below the preview.
         *
         * @param {string} id element id
         * @param {string} name template name
         * @param {object} context template context
         * @param {Function} bindEvents binds the editor's controls
         */
        function showEditor(id, name, context, bindEvents) {
            var el = document.getElementById(id);
            if (!el) {
                return;
            }
            el.style.display = 'block';
            renders.push(renderInto(el, name, context).then(function(shown) {
                if (shown) {
                    bindEvents();
                }
                return shown;
            }));
        }

        var slidesSection = document.getElementById('pe-builder-slides');
        if (slidesSection) {
            slidesSection.style.display = 'block';
        }
        var playerArea = document.getElementById('pe-builder-player-area');
        if (playerArea && manifest) {
            renders.push(renderPlayerHTML(playerArea, true));
        }
        if (manifest && manifest.slides && manifest.slides.length) {
            // Slide text editor — always available, independent of the voiceover setting.
            showEditor('pe-slidetext-editor', 'player_slidetext_editor', slideTextEditorContext(), bindSlideTextEditorEvents);
            if (cfg.enableVoiceover) {
                showEditor('pe-narration-editor', 'player_narration_editor', narrationEditorContext(), bindNarrationEditorEvents);
            }
        }
        // Quiz editor (shown when quiz questions exist)
        if (manifest && manifest.quizQuestions && manifest.quizQuestions.length) {
            showEditor('pe-quiz-editor', 'player_quiz_editor', quizEditorContext(), bindQuizEditorEvents);
        }
        return Promise.all(renders).then(function() {
            // Controls drawn while the AI is working stay off until it has finished.
            if (generationRunning) {
                setGenerationRunning(true);
            }
            return null;
        });
    }

    /**
     *
     */
    function handleGenerateAllVoiceovers() {
        if (generationRunning || !manifest || !manifest.slides) {
 return;
}
        if (manifest.slides.some(function(slide) {
 return slide.narrationGenerationFailed;
})
                // eslint-disable-next-line no-alert
                && !window.confirm(langStr('pl_retryconfirm', voiceCost()))) {
 return;
}
        setGenerationRunning(true);
        lastVoiceoverError = '';
        var btn = document.getElementById('pe-vo-btn');
        var statusEl = document.getElementById('pe-vo-status');
        var slides = manifest.slides;
        if (btn) {
 btn.disabled = true;
}
        if (statusEl) {
 statusEl.style.display = 'block'; statusEl.textContent = langStr('pl_genvoiceovers', {n: 1, total: slides.length});
}

        var idx = 0;
        var failCount = 0;
        var failedSlides = [];
        // Use language selected in the concept builder form (if set), falling back to
        // the page-load cfg value (from the Moodle activity's saved settings).
        var voiceLang = conceptSelectedLanguage || cfg.voiceLanguage || 'en-AU';
        manifest.voiceStyle = selectedVoiceStyle || cfg.voiceStyle || 'Zephyr';

        /**
         *
         */
        function doNext() {
            if (idx >= slides.length) {
                setGenerationRunning(false);
                if (btn) {
 btn.disabled = false;
}
                if (failCount > 0) {
                    if (statusEl) {
                        statusEl.textContent = langStr(failedSlides.length === 1 ? 'pl_vofailed_one' : 'pl_vofailed_many', {
                                done: slides.length - failCount,
                                total: slides.length,
                                slides: failedSlides.join(', '),
                                cost: voiceCost()
                            }) + (lastVoiceoverError ? ' (' + lastVoiceoverError + ')' : '');
                    }
                } else {
                    if (statusEl) {
 statusEl.textContent = langStr('pl_vo_alldone', slides.length);
}
                }
                return;
            }
            // Never automatically repeat a possibly charged request. Keep any old link,
            // name the failed slide, and require a deliberate, warned manual retry.
            /**
             *
             * @param {*} reason
             */
            function voiceoverFailed(reason) {
                slides[idx].narrationGenerationFailed = true;
                refreshNarrationState(idx);
                failCount++;
                failedSlides.push(idx + 1);
                if (reason) {
 lastVoiceoverError = reason;
}
                idx++;
                doNext();
            }

            var slide = slides[idx];
            var voText = buildVoiceoverText(slide);
            if (slide.narrationOmitted || (slide.voiceoverUrl && typeof slide.generatedNarrationText === 'string'
                    && !narration.stale(slide) && !slide.narrationGenerationFailed
                    && slide.generatedNarrationVoice === manifest.voiceStyle
                    && slide.generatedNarrationLanguage === voiceLang)) {
 // eslint-disable-next-line max-statements-per-line
 idx++; doNext(); return;
}
            slide.narrationRequested = true;
            if (!voText) {
 voiceoverFailed(langStr('pl_narrationempty')); return;
}
            if (statusEl) {
 statusEl.textContent = langStr('pl_genvoiceover_n', {n: idx + 1, total: slides.length});
}

            ajaxPost(cfg.ajaxUrl, {
                action: 'generate_voiceover',
                sesskey: cfg.sesskey,
                cmid: cfg.cmid
            }, JSON.stringify({
                slideIndex: idx,
                text: voText,
                language: voiceLang,
                voice: selectedVoiceStyle || cfg.voiceStyle || 'Zephyr'
            }), function(data) {
                if (data && data.success && data.audioUrl) {
                    slides[idx].voiceoverUrl = data.audioUrl;
                    slides[idx].generatedNarrationText = voText;
                    slides[idx].generatedNarrationVoice = manifest.voiceStyle;
                    slides[idx].generatedNarrationLanguage = voiceLang;
                    slides[idx].narrationGenerationFailed = false;
                    slides[idx].narrationScript = voText;
                    refreshNarrationState(idx);
                    idx++;
                    doNext();
                    return;
                }
                voiceoverFailed(data && data.error ? data.error : '');
            }, function(err) {
                voiceoverFailed(err || '');
            });
        }
        doNext();
    }

    /**
     *
     */
    function handleSave() {
        if (generationRunning) {
 return;
}
        var saveStatusId = (selectedMode === 'concept') ? 'pe-concept-generate-status' : 'pe-generate-status';
        if (!manifest || !manifest.slides) {
            showStatus(saveStatusId, langStr('pl_nothingtosave'), 'error');
            return;
        }
        if (cfg.enableVoiceover && manifest.slides.some(narration.incomplete)) {
            showStatus(saveStatusId, langStr('pl_narration_incomplete_save'), 'error');
            return;
        }
        manifest.slides.forEach(function(slide) {
 slide.narrationScript = buildVoiceoverText(slide);
});
        setGenerationRunning(true);
        var saveBtn = document.getElementById('pe-save-btn');
        if (saveBtn) {
 saveBtn.disabled = true; saveBtn.innerHTML = spinner() + langStr('pl_saving');
}

        // Process pending image uploads first, then save.
        processImageUploads(function() {
            manifest.locked = true;
            ajaxPost(cfg.ajaxUrl, {
                action: 'save_manifest',
                sesskey: cfg.sesskey,
                cmid: cfg.cmid
            }, JSON.stringify({manifest: manifest}), function(data) {
                if (data && data.success) {
                    // Reload page in player mode.
                    window.location.href = window.location.pathname + '?id=' + cfg.cmid;
                } else {
                    setGenerationRunning(false);
                    if (saveBtn) {
 saveBtn.disabled = false; saveBtn.innerHTML = icon('save') + langStr('pl_savepublish');
}
                    showStatus(saveStatusId, langStr('pl_savefailed', data && data.error ? data.error : langStr('pl_unknownerror')), 'error');
                }
            }, function(err) {
                setGenerationRunning(false);
                if (saveBtn) {
 saveBtn.disabled = false; saveBtn.innerHTML = icon('save') + langStr('pl_savepublish');
}
                showStatus(saveStatusId, langStr('pl_savefailed', err), 'error');
            });
        });
    }

    /**
     *
     * @param {*} callback
     */
    function processImageUploads(callback) {
        var keys = Object.keys(pendingImageUploads);
        var idx = 0;

        /**
         *
         */
        function doNext() {
            if (idx >= keys.length) {
 callback(); return;
}
            var slideIndex = parseInt(keys[idx], 10);
            var file = pendingImageUploads[slideIndex];

            var formData = new FormData();
            formData.append('action', 'upload_image');
            formData.append('sesskey', cfg.sesskey);
            formData.append('cmid', cfg.cmid);
            formData.append('slide_index', slideIndex);
            formData.append('imagefile', file);

            var xhr = new XMLHttpRequest();
            xhr.open('POST', cfg.ajaxUrl, true);
            xhr.onload = function() {
                try {
                    var data = JSON.parse(xhr.responseText);
                    if (data && data.success && data.imageUrl && manifest.slides[slideIndex]) {
                        manifest.slides[slideIndex].imageUrl = data.imageUrl;
                    }
                // eslint-disable-next-line no-empty
                } catch (e) {}
                delete pendingImageUploads[slideIndex];
                idx++;
                doNext();
            };
            xhr.onerror = function() {
 idx++; doNext();
};
            xhr.send(formData);
        }
        doNext();
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // PLAYER (shared between builder preview and standalone player)
    // ─────────────────────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} app
     */
    function renderPlayer(app) {
        if (!manifest || !manifest.slides || !manifest.slides.length) {
            renderInto(app, 'player_empty', {
                editurl: cfg.canManage ? window.location.pathname + '?id=' + cfg.cmid + '&edit=1' : false
            });
            return;
        }
        renderPlayerHTML(app, false);
    }

    /**
     *
     * @param {*} container
     * @param {*} isBuilderPreview
     * @returns {Promise<boolean>} true once the player is on the page
     */
    function renderPlayerHTML(container, isBuilderPreview) {
        Object.keys(audioElements).forEach(function(k) {
            var audio = audioElements[k];
            clearTimeout(audio._peTimer);
            audio.onplay = audio.onplaying = audio.onwaiting = audio.onpause = audio.onerror = audio.onended = null;
            audio.pause();
            audio.removeAttribute('src');
            audio.load();
        });
        audioElements = {};
        audioBlocked = {};
        audioFailed = {};
        isPlayingAudio = false;
        var slides = manifest.slides;
        currentSlide = 0;
        listenedSlides = {};
        videoWatched = {};
        isBuilderPreviewMode = isBuilderPreview;
        totalSlides = slides.length;
        // Reset attempt tracking for this render session
        attemptStartTime = Date.now();
        slideEntryTime = Date.now();
        lastSlideIdx = -1;
        attemptSlideTimes = {};
        attemptAnswers = [];
        // Initialise quiz questions for this render (player mode only)
        quizQuestions = (!isBuilderPreview && manifest && manifest.quizQuestions && Array.isArray(manifest.quizQuestions))
            ? manifest.quizQuestions : [];
        var hasAnyVoiceover = !isBuilderPreview && !!cfg.enableVoiceover && slides.some(function(s) {
            return s && s.voiceoverUrl && !s.narrationOmitted;
        });
        presentationStarted = !hasAnyVoiceover;
        return renderInto(container, 'player', {
            transition: cfg.slideTransition || 'slide',
            accentcolor: cfg.accentColor || '#3b82f6',
            slides: slides.map(function(slide, i) {
                return slideContext(slide, i, isBuilderPreview);
            }),
            dots: slides.map(function(slide, i) {
                return {index: i, active: i === 0, label: langStr('pl_slide_n', i + 1)};
            }),
            singleslide: slides.length <= 1,
            progress: Math.round((1 / slides.length) * 100),
            counter: '1 / ' + slides.length,
            isbuilder: !!isBuilderPreview,
            hasvoiceover: hasAnyVoiceover,
            hasquiz: !isBuilderPreview && quizQuestions.length > 0,
            hascertificate: !isBuilderPreview && !!cfg.enableCertificate && quizQuestions.length === 0
        }).then(function(shown) {
            if (shown) {
                playerDrawn(slides, isBuilderPreview);
            }
            return shown;
        });
    }

    /**
     * Connect a player that has just been drawn and show its first slide.
     *
     * @param {Array} slides the slides
     * @param {boolean} isBuilderPreview whether this is the preview in the slide editor
     */
    function playerDrawn(slides, isBuilderPreview) {
        showSlide(currentSlide, slides.length, false);
        bindPlayerEvents(slides, isBuilderPreview);
        var startBtn = document.getElementById('pe-start-btn');
        if (startBtn) {
 startBtn.addEventListener('click', function() {
            presentationStarted = true;
            document.getElementById('pe-start-presentation').remove();
            startAudio(currentSlide, slides[currentSlide]);
            refreshAdvanceControls();
        });
}

        // Attach YouTube IFrame API postMessage listener (once per AMD module load)
        // to detect when a must-watch video has fully played so the Next button unlocks.
        if (!ytMsgListenerBound) {
            ytMsgListenerBound = true;
            window.addEventListener('message', function(e) {
                // Accept both standard and privacy-enhanced YouTube embed origins
                if (e.origin !== 'https://www.youtube.com' && e.origin !== 'https://www.youtube-nocookie.com') {
 return;
}
                try {
                    var data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
                    if (!data || data.event !== 'infoDelivery') {
 return;
}
                    // Use loose == so both numeric 0 and string "0" are caught
                    if (!data.info || data.info.playerState != 0) {
 return;
} // 0 = ended
                    var mslides = manifest && manifest.slides;
                    if (!mslides) {
 return;
}
                    for (var si = 0; si < mslides.length; si++) {
                        if (!mslides[si] || mslides[si].type !== 'pe-video-slide' || !mslides[si].mustWatchVideo) {
 continue;
}
                        var vtframe = document.getElementById('pe-video-iframe-' + si);
                        if (vtframe && vtframe.contentWindow === e.source) {
                            videoWatched[si] = true;
                            if (si === currentSlide) {
                                var nxBtn = document.getElementById('pe-next-btn');
                                // eslint-disable-next-line max-depth
                                if (nxBtn) {
 nxBtn.disabled = !canAdvanceFromSlide(si, mslides);
}
                                refreshMustWatchBanner(si);
                                refreshAdvanceControls();
                            }
                            break;
                        }
                    }
                // eslint-disable-next-line no-empty
                } catch (_eyt) {}
            });
        }
    }

    // Returns true if the user is allowed to advance past slide idx.
    // Updates the "Watch full video to continue" banner for a must-watch video slide.
    /**
     *
     * @param {*} idx
     */
    function refreshMustWatchBanner(idx) {
        if (isBuilderPreviewMode) {
 return;
}
        var mslides = manifest && manifest.slides;
        if (!mslides) {
 return;
}
        var slide = mslides[idx];
        if (!slide || slide.type !== 'pe-video-slide' || !slide.mustWatchVideo) {
 return;
}
        var banner = document.getElementById('pe-must-watch-banner-' + idx);
        if (banner) {
 banner.style.display = videoWatched[idx] ? 'none' : 'flex';
}
    }

    /**
     *
     * @param {*} idx
     * @param {*} slides
     */
    function canAdvanceFromSlide(idx, slides) {
        if (!presentationStarted && !isBuilderPreviewMode) {
 return false;
}
        if (isBuilderPreviewMode) {
 return true;
}
        var slide = slides && slides[idx];
        // Must-watch video gate (independent of voiceover setting)
        if (slide && slide.mustWatchVideo && slide.type === 'pe-video-slide' && !videoWatched[idx]) {
 return false;
}
        if (!cfg.requireVoiceover) {
 return true;
}
        if (!slide || !slide.voiceoverUrl || slide.narrationOmitted || !cfg.enableVoiceover) {
 return true;
}
        return !!listenedSlides[idx];
    }

    // Updates the global footer audio button and instruction text for the given slide.
    /**
     *
     * @param {*} idx
     */
    // eslint-disable-next-line complexity
    function updateGlobalAudioBtn(idx) {
        if (idx !== currentSlide) {
 return;
}
        var slide = manifest && manifest.slides && manifest.slides[idx];
        var hasVoiceover = !isBuilderPreviewMode && cfg.enableVoiceover && slide && slide.voiceoverUrl && !slide.narrationOmitted;

        var audioBtnEl = document.getElementById('pe-audio-btn');
        var instructionEl = document.getElementById('pe-audio-instruction');
        var instructionTextEl = document.getElementById('pe-audio-instruction-text');

        if (!hasVoiceover) {
            if (audioBtnEl) {
 audioBtnEl.style.display = 'none';
}
            if (instructionEl) {
 instructionEl.style.visibility = 'hidden';
}
            return;
        }

        if (audioBtnEl) {
 audioBtnEl.style.display = '';
}
        if (instructionEl) {
            instructionEl.style.visibility = '';
            // Determine instruction message
            if (audioFailed[idx]) {
                instructionEl.className = 'pe-audio-instruction pe-audio-instruction--locked';
                if (instructionTextEl) {
 instructionTextEl.textContent = langStr('pl_narration_unavailable');
}
            } else if (audioBlocked[idx] && !listenedSlides[idx]) {
                // The browser refused to start it on its own; say so rather than leaving
                // the student looking at a silent slide.
                instructionEl.className = 'pe-audio-instruction pe-audio-instruction--locked';
                if (instructionTextEl) {
 instructionTextEl.textContent = langStr('pl_presstoplay');
}
            } else if (cfg.requireVoiceover && !listenedSlides[idx]) {
                instructionEl.className = 'pe-audio-instruction pe-audio-instruction--locked';
                if (instructionTextEl) {
 instructionTextEl.textContent = langStr('pl_listentocontinue');
}
            } else {
                instructionEl.className = 'pe-audio-instruction';
                if (instructionTextEl) {
 instructionTextEl.textContent = langStr('pl_listen');
}
            }
        }

        // Sync play/pause icon
        var audio = audioElements[idx];
        if (audioBtnEl) {
            audioBtnEl.innerHTML = (audio && !audio.paused) ? icon('pause') : icon('play');
        }
    }

    // Alias — showSlide() calls updateAudioHint; maps to the global audio button updater.
    /**
     *
     * @param {*} idx
     */
    function updateAudioHint(idx) {
        updateGlobalAudioBtn(idx);
    }

    /**
     *
     * @param {*} slides
     * @param {*} isBuilderPreview
     */
    function bindPlayerEvents(slides, isBuilderPreview) {
        playerGlobalListeners.forEach(function(remove) {
 remove();
});
        playerGlobalListeners = [];
        var prevBtn = document.getElementById('pe-prev-btn');
        var nextBtn = document.getElementById('pe-next-btn');

        if (prevBtn) {
 prevBtn.addEventListener('click', function() {
            if (currentSlide > 0) {
 currentSlide--; showSlide(currentSlide, slides.length, !isBuilderPreview);
}
        });
}

        if (nextBtn) {
 nextBtn.addEventListener('click', function() {
            if (currentSlide === slides.length - 1 && !isBuilderPreview && quizQuestions.length > 0) {
                showQuiz(false);
                return;
            }
            if (currentSlide < slides.length - 1) {
                if (!canAdvanceFromSlide(currentSlide, slides)) {
 return;
}
                currentSlide++;
                showSlide(currentSlide, slides.length, !isBuilderPreview);
            }
        });
}

        // Dot navigation
        var dots = document.getElementById('pe-dots');
        if (dots) {
            dots.addEventListener('click', function(e) {
                var btn = e.target.closest ? e.target.closest('[data-index]') : null;
                if (!btn) {
                    // IE fallback
                    var t = e.target;
                    while (t && t !== dots) {
                        if (t.hasAttribute && t.hasAttribute('data-index')) {
 btn = t; break;
}
                        t = t.parentNode;
                    }
                }
                if (btn) {
                    var idx = parseInt(btn.getAttribute('data-index'), 10);
                    if (!isNaN(idx)) {
                        if (idx > currentSlide && !canAdvanceFromSlide(currentSlide, slides)) {
 return;
}
                        currentSlide = idx;
                        showSlide(currentSlide, slides.length, !isBuilderPreview);
                    }
                }
            });
        }

        // Keyboard navigation
        // eslint-disable-next-line complexity
        bindPlayerGlobal(document, 'keydown', function(e) {
            if (generationRunning || !presentationStarted) {
 return;
}
            var tag = document.activeElement ? document.activeElement.tagName : '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
 return;
}
            if (document.activeElement && document.activeElement.isContentEditable) {
 return;
}
            // FIX-QUIZ-KEYNAV: slide navigation must not run while the quiz overlay is
            // open. It used to re-enter showQuiz(), which restarts the quiz from question
            // one — wiping the student's answers mid-quiz, and (since the retry feature)
            // wiping the results of the whole preceding run as well.
            if (isQuizOpen()) {
 return;
}
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                if (currentSlide === slides.length - 1 && !isBuilderPreviewMode && quizQuestions.length > 0) {
                    showQuiz(false);
                    return;
                }
                if (currentSlide < slides.length - 1) {
                    if (!canAdvanceFromSlide(currentSlide, slides)) {
 return;
}
                    currentSlide++;
                    showSlide(currentSlide, slides.length, !isBuilderPreview);
                }
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                if (currentSlide > 0) {
 currentSlide--; showSlide(currentSlide, slides.length, !isBuilderPreview);
}
            } else if (e.key === 'Escape' || e.key === 'f' || e.key === 'F') {
                if (e.key !== 'Escape') {
                    var player = document.querySelector('.pe-player');
                    if (!player) {
 return;
}
                    var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                    if (!isFs) {
                        if (player.requestFullscreen) {
 player.requestFullscreen();
} else if (player.webkitRequestFullscreen) {
 player.webkitRequestFullscreen();
}
                    }
                }
            }
        });

        // Touch swipe navigation (mobile)
        (function() {
            var viewport = document.querySelector('.pe-slide-viewport');
            if (!viewport) {
 return;
}
            var startX = 0;
            var startY = 0;
            var moved = false;
            viewport.addEventListener('touchstart', function(e) {
                startX = e.touches[0].clientX;
                startY = e.touches[0].clientY;
                moved = false;
            }, {passive: true});
            // eslint-disable-next-line no-unused-vars
            viewport.addEventListener('touchmove', function(e) {
                moved = true;
            }, {passive: true});
            viewport.addEventListener('touchend', function(e) {
                if (!moved) {
 return;
}
                // FIX-QUIZ-KEYNAV: same guard as the keyboard handler — a swipe behind the
                // quiz overlay must not restart the quiz.
                if (isQuizOpen()) {
 return;
}
                var dx = e.changedTouches[0].clientX - startX;
                var dy = e.changedTouches[0].clientY - startY;
                if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) {
 return;
}
                if (dx < 0) {
                    // Swipe left → next
                    if (currentSlide === slides.length - 1 && !isBuilderPreviewMode && quizQuestions.length > 0) {
 showQuiz(false); return;
}
                    if (currentSlide < slides.length - 1) {
                        if (!canAdvanceFromSlide(currentSlide, slides)) {
 return;
}
                        currentSlide++;
                        showSlide(currentSlide, slides.length, !isBuilderPreview);
                    }
                } else {
                    // Swipe right → prev
                    if (currentSlide > 0) {
 currentSlide--; showSlide(currentSlide, slides.length, !isBuilderPreview);
}
                }
            }, {passive: true});
        }());

        // Fullscreen toggle button
        var fsBtn = document.getElementById('pe-fullscreen-btn');
        if (fsBtn) {
            fsBtn.addEventListener('click', function() {
                var player = document.querySelector('.pe-player');
                if (!player) {
 return;
}
                var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                if (!isFs) {
                    if (player.requestFullscreen) {
 player.requestFullscreen();
} else if (player.webkitRequestFullscreen) {
 player.webkitRequestFullscreen();
}
                } else {
                    if (document.exitFullscreen) {
 document.exitFullscreen();
} else if (document.webkitExitFullscreen) {
 document.webkitExitFullscreen();
}
                }
            });
            ['fullscreenchange', 'webkitfullscreenchange'].forEach(function(evt) {
                bindPlayerGlobal(document, evt, function() {
                    var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                    var expand = document.querySelector('.pe-fs-expand');
                    var compress = document.querySelector('.pe-fs-compress');
                    if (expand) {
 if (isFs) {
 expand.classList.add('pe-fs-hidden');
} else {
 expand.classList.remove('pe-fs-hidden');
}
}
                    if (compress) {
 if (isFs) {
 compress.classList.remove('pe-fs-hidden');
} else {
 compress.classList.add('pe-fs-hidden');
}
}
                    // Scale slide content uniformly: zoom the 960x540 baseline to fill the screen
                    var player = document.querySelector('.pe-player');
                    if (player) {
                        if (isFs) {
                            var footer = player.querySelector('.pe-footer-bar');
                            var footerH = footer ? footer.offsetHeight : 48;
                            var availW = window.innerWidth;
                            var availH = window.innerHeight - footerH;
                            var scale = Math.min(availW / 960, availH / 540);
                            scale = Math.round(scale * 1000) / 1000;
                            player.style.setProperty('--pe-fs-zoom', scale);
                        } else {
                            player.style.removeProperty('--pe-fs-zoom');
                        }
                    }
                });
            });
        }

        // Quiz CTA button
        var quizCtaBind = document.getElementById('pe-quiz-cta-btn');
        if (quizCtaBind) {
 quizCtaBind.addEventListener('click', function() {
 showQuiz(false);
});
}

        // Certificate footer button (no-quiz path)
        var certFooterBind = document.getElementById('pe-cert-footer-btn');
        if (certFooterBind) {
 certFooterBind.addEventListener('click', showCertificate);
}

        // Image upload buttons + remove/add toggle in builder mode
        if (isBuilderPreview) {
            var viewport = document.getElementById('pe-slide-viewport');
            // Listen on the player root so clicks in the video builder bar (outside viewport) are also caught
            var playerRoot = document.getElementById('pe-player-root') || viewport;
            if (viewport) {
                viewport.addEventListener('change', function(e) {
                    if (e.target && e.target.type === 'file' && e.target.classList.contains('pe-img-file-input')) {
                        var slideIdx = parseInt(e.target.getAttribute('data-slide'), 10);
                        if (!isNaN(slideIdx) && e.target.files && e.target.files[0]) {
                            handleSlideImageUpload(slideIdx, e.target.files[0]);
                        }
                    }
                });
            }
            if (playerRoot) {
                // eslint-disable-next-line complexity
                playerRoot.addEventListener('click', function(e) {
                    // Resolve clicked action — walk up the DOM to find a data-action element
                    var actionEl = e.target;
                    var actionBtn = null;
                    while (actionEl && actionEl !== playerRoot) {
                        if (actionEl.getAttribute && actionEl.getAttribute('data-action')) {
 actionBtn = actionEl; break;
}
                        actionEl = actionEl.parentElement;
                    }
                    var resolvedAction = actionBtn ? actionBtn.getAttribute('data-action') : null;

                    // Delete custom slide (pe-video-slide / pe-image-slide)
                    if (resolvedAction === 'delete-custom-slide') {
                        var delIdx = parseInt(actionBtn.getAttribute('data-slide'), 10);
                        if (!isNaN(delIdx) && manifest && manifest.slides) {
                            manifest.slides.splice(delIdx, 1);
                            var newPending = {};
                            Object.keys(pendingImageUploads).forEach(function(k) {
                                var ki = parseInt(k, 10);
                                if (ki < delIdx) {
 newPending[ki] = pendingImageUploads[ki];
} else if (ki > delIdx) {
 newPending[ki - 1] = pendingImageUploads[ki];
}
                            });
                            pendingImageUploads = newPending;
                            showBuilderSlides();
                        }
                        return;
                    }

                    // Cancel edit video slide — re-hides the panel if user dismisses it
                    if (resolvedAction === 'cancel-edit-video') {
                        var cancelIdx = parseInt(actionBtn.getAttribute('data-slide'), 10);
                        var cancelPanel = document.getElementById('pe-edit-video-panel-' + cancelIdx);
                        if (cancelPanel) {
 cancelPanel.style.display = 'none';
}
                        return;
                    }

                    // Save edited video slide
                    if (resolvedAction === 'save-edit-video') {
                        var saveIdx = parseInt(actionBtn.getAttribute('data-slide'), 10);
                        var urlInEl = document.getElementById('pe-edit-video-url-' + saveIdx);
                        var titleInEl = document.getElementById('pe-edit-video-title-' + saveIdx);
                        var mwInEl = document.getElementById('pe-edit-video-mustwatch-' + saveIdx);
                        var newUrl = urlInEl ? urlInEl.value.trim() : '';
                        var newTitle = titleInEl ? titleInEl.value.trim() : '';
                        var newMw = mwInEl ? mwInEl.checked : false;
                        var newEmbed = youtubeEmbedUrl(newUrl);
                        if (!newEmbed) {
                            if (urlInEl) {
 urlInEl.focus(); urlInEl.style.outline = '2px solid #ef4444';
}
                            return;
                        }
                        if (urlInEl) {
 urlInEl.style.outline = '';
}
                        if (!isNaN(saveIdx) && manifest && manifest.slides && manifest.slides[saveIdx]) {
                            manifest.slides[saveIdx].videoUrl = newUrl;
                            manifest.slides[saveIdx].title = newTitle || manifest.slides[saveIdx].title;
                            manifest.slides[saveIdx].mustWatchVideo = newMw;
                            showBuilderSlides();
                        }
                        return;
                    }

                    // eslint-disable-next-line no-nested-ternary
                    var btn = e.target && e.target.classList && e.target.classList.contains('pe-slide-img-toggle-btn') ? e.target
                            : (e.target && e.target.parentElement && e.target.parentElement.classList && e.target.parentElement.classList.contains('pe-slide-img-toggle-btn') ? e.target.parentElement : null);
                    if (!btn) {
 return;
}
                    e.preventDefault();
                    var slideIdx = parseInt(btn.getAttribute('data-slide'), 10);
                    var action = btn.getAttribute('data-action');
                    if (isNaN(slideIdx) || !manifest || !manifest.slides || !manifest.slides[slideIdx]) {
 return;
}

                    // Regenerate image for this slide (costs 2 credits)
                    if (action === 'regen-image') {
                        var regenPrompt = manifest.slides[slideIdx].imagePrompt;
                        if (!regenPrompt) {
 return;
}
                        var imgCont = document.getElementById('pe-slide-img-' + slideIdx);
                        if (!imgCont) {
 return;
}
                        btn.disabled = true;
                        setGenerationRunning(true);
                        btn.innerHTML = spinner() + ' ' + langStr('pl_generating');
                        renderInto(imgCont, 'player_slide_image', slideImageContext(slideIdx, {imageloading: true, overlay: false}));
                        ajaxPost(cfg.ajaxUrl, {
                            action: 'generate_concept_image',
                            sesskey: cfg.sesskey,
                            cmid: cfg.cmid
                        }, JSON.stringify({slideIndex: slideIdx, imagePrompt: regenPrompt}), function(data) {
                            setGenerationRunning(false);
                            if (data && data.success && data.imageUrl) {
                                manifest.slides[slideIdx].imageUrl = data.imageUrl;
                                showNewImage(imgCont, slideIdx, data.imageUrl);
                                imgCont.className = 'pe-slide-image-col';
                            } else {
                                renderInto(imgCont, 'player_slide_image', slideImageContext(slideIdx, {
                                    imageerror: (data && data.error) || langStr('pl_generationfailed_short')
                                }));
                            }
                        }, function(err) {
                            setGenerationRunning(false);
                            renderInto(imgCont, 'player_slide_image', slideImageContext(slideIdx, {imageerror: langStr('pl_failed', err)}));
                        });
                        return; // Skip immediate re-render below
                    }

                    if (action === 'remove-custom-image') {
                        // V1.0.71: Clear uploaded image from custom image slide (keeps the slide itself)
                        manifest.slides[slideIdx].imageUrl = null;
                        showBuilderSlides();
                        return;
                    } else if (action === 'remove-image') {
                        manifest.slides[slideIdx].noImage = true;
                        manifest.slides[slideIdx].imageUrl = null;
                    } else if (action === 'add-image') {
                        manifest.slides[slideIdx].noImage = false;
                    }
                    var oldEl = document.getElementById('pe-slide-' + slideIdx);
                    if (oldEl) {
                        Templates.renderForPromise('mod_productexplainer/player_slide',
                            Object.assign({icons: ICONS}, slideContext(manifest.slides[slideIdx], slideIdx, true))
                        ).then(function(result) {
                            // The deck may have been redrawn in the meantime.
                            if (oldEl.isConnected) {
                                Templates.replaceNode(oldEl, result.html, result.js);
                            }
                            return null;
                        }).catch(Notification.exception);
                    }
                });
            }
        }

        // Global footer audio button (player mode)
        if (!isBuilderPreview && cfg.enableVoiceover) {
            var audioBtn = document.getElementById('pe-audio-btn');
            if (audioBtn) {
                audioBtn.addEventListener('click', function() {
                    var slide = slides[currentSlide];
                    if (slide && slide.voiceoverUrl) {
                        presentationStarted = true;
                        var gate = document.getElementById('pe-start-presentation');
                        if (gate) {
 gate.remove();
}
                        toggleAudio(currentSlide, slide);
                        refreshAdvanceControls();
                    }
                });
            }
        }
    }

    /**
     *
     * @param {*} idx
     * @param {*} total
     * @param {*} autoPlayAudio
     */
    // eslint-disable-next-line complexity, no-unused-vars
    function showSlide(idx, total, autoPlayAudio) {
        // Record dwell time on the previous slide before switching
        if (!isBuilderPreviewMode && slideEntryTime > 0 && lastSlideIdx >= 0) {
            var secsSoFar = Math.round((Date.now() - slideEntryTime) / 1000);
            var prevSlide = manifest && manifest.slides && manifest.slides[lastSlideIdx];
            attemptSlideTimes[lastSlideIdx] = {
                idx:   lastSlideIdx,
                type:  prevSlide ? (prevSlide.type || prevSlide.slideType || '') : '',
                title: prevSlide ? (prevSlide.title || prevSlide.productName || prevSlide.conceptName || langStr('pl_slide_n', lastSlideIdx + 1)) : langStr('pl_slide_n', lastSlideIdx + 1),
                secs:  secsSoFar
            };
        }
        lastSlideIdx = idx;
        slideEntryTime = Date.now();
        var slides = document.querySelectorAll('.pe-slide');
        for (var i = 0; i < slides.length; i++) {
            slides[i].classList.remove('pe-active');
        }
        var target = document.getElementById('pe-slide-' + idx);
        if (target) {
 target.classList.add('pe-active');
}

        var prevBtn = document.getElementById('pe-prev-btn');
        var nextBtn = document.getElementById('pe-next-btn');
        if (prevBtn) {
 prevBtn.disabled = (idx === 0);
}
        var isLastSlide = (idx === total - 1);
        var hasQuiz = !isBuilderPreviewMode && quizQuestions.length > 0;
        var nextDisabled = (isLastSlide && !hasQuiz);
        if (!isLastSlide && !isBuilderPreviewMode) {
            var slideData = manifest && manifest.slides && manifest.slides[idx];
            // Must-watch video gate
            if (slideData && slideData.mustWatchVideo && !videoWatched[idx]) {
                nextDisabled = true;
            }
            // Voiceover gate
            if (!nextDisabled && cfg.enableVoiceover && cfg.requireVoiceover && slideData && slideData.voiceoverUrl && !slideData.narrationOmitted && !listenedSlides[idx]) {
                nextDisabled = true;
            }
        }
        if (nextBtn) {
            nextBtn.style.display = (isLastSlide && !hasQuiz) ? 'none' : '';
            nextBtn.disabled = nextDisabled;
        }
        refreshMustWatchBanner(idx);
        updateAudioHint(idx);

        // Subscribe to YouTube postMessage events so the player delivers infoDelivery state changes.
        // YouTube will not proactively send playerState events unless the page sends a "listening"
        // subscription message first.  Do this every time we land on a must-watch slide that
        // hasn't been completed yet, both immediately and on the iframe's load event.
        if (!isBuilderPreviewMode) {
            (function() {
                var mswSlide = manifest && manifest.slides && manifest.slides[idx];
                if (!mswSlide || !mswSlide.mustWatchVideo || mswSlide.type !== 'pe-video-slide' || videoWatched[idx]) {
 return;
}
                var ytf = document.getElementById('pe-video-iframe-' + idx);
                if (!ytf) {
 return;
}
                /**
                 *
                 */
                function ytSubscribe() {
                    try {
 ytf.contentWindow.postMessage('{"event":"listening","id":"1"}', 'https://www.youtube.com');
// eslint-disable-next-line no-empty
} catch (_) {}
                    try {
 ytf.contentWindow.postMessage('{"event":"listening","id":"1"}', 'https://www.youtube-nocookie.com');
// eslint-disable-next-line no-empty
} catch (_) {}
                }
                ytSubscribe();
                ytf.onload = ytSubscribe;
            })();
        }

        var counter = document.getElementById('pe-counter');
        if (counter) {
 counter.textContent = (idx + 1) + ' / ' + total;
}

        var fill = document.getElementById('pe-progress-fill');
        if (fill) {
 fill.style.width = Math.round(((idx + 1) / total) * 100) + '%';
}

        var dots = document.querySelectorAll('.pe-dot');
        for (var j = 0; j < dots.length; j++) {
            dots[j].classList.toggle('pe-dot-active', j === idx);
        }

        // Stop any playing audio when navigating slides
        if (Object.keys(audioElements).length) {
            Object.keys(audioElements).forEach(function(k) {
                if (audioElements[k]) {
                    audioElements[k].pause();
                    audioElements[k].currentTime = 0;
                }
            });
            isPlayingAudio = false;
        }

        // Update global audio button state for this slide
        updateGlobalAudioBtn(idx);

        // Auto-play voiceover for this slide (browser autoplay policy may silently block on page load)
        if (!isBuilderPreviewMode && cfg.enableVoiceover && presentationStarted) {
            var autoSlide = manifest && manifest.slides && manifest.slides[idx];
            if (autoSlide && autoSlide.voiceoverUrl) {
                startAudio(idx, autoSlide);
            }
        }

        // Show quiz CTA on last slide when quiz questions are available
        var quizCtaEl = document.getElementById('pe-quiz-cta-btn');
        var audioInstEl = document.getElementById('pe-audio-instruction');
        if (quizCtaEl) {
            var onLastSlide = (idx === total - 1) && !isBuilderPreviewMode && quizQuestions.length > 0;
            quizCtaEl.style.display = onLastSlide ? '' : 'none';
            if (audioInstEl) {
 audioInstEl.style.visibility = onLastSlide ? 'hidden' : '';
}
        }
        // Show certificate button on last slide (no-quiz path)
        var certFooterBtnEl = document.getElementById('pe-cert-footer-btn');
        if (certFooterBtnEl) {
            var onLastForCert = (idx === total - 1) && !isBuilderPreviewMode;
            certFooterBtnEl.style.display = onLastForCert ? '' : 'none';
            if (onLastForCert && audioInstEl) {
 audioInstEl.style.visibility = 'hidden';
}
        }

        // Update video builder toolbar when navigating in builder mode
        if (isBuilderPreviewMode) {
            updateVideoBuilderBar();
        }
        refreshAdvanceControls();
    }

    /**
     *
     * @param {*} slideIndex
     * @param {*} file
     */
    function handleSlideImageUpload(slideIndex, file) {
        var allowed = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
        if (allowed.indexOf(file.type) === -1) {
            // eslint-disable-next-line no-alert
            alert(langStr('pl_imagetypes'));
            return;
        }
        pendingImageUploads[slideIndex] = file;

        // Show preview immediately using blob URL.
        var imgContainer = document.getElementById('pe-slide-img-' + slideIndex);
        if (imgContainer) {
            var blobUrl = URL.createObjectURL(file);
            renderInto(imgContainer, 'player_slide_image', slideImageContext(slideIndex, {
                imageurl: blobUrl,
                imagestyle: 'width:100%;height:100%;object-fit:cover;',
                changeonly: true
            }));
        } else {
            // Fallback for pe-image-slide type (no pe-slide-img-* container).
            var slideEl = document.getElementById('pe-slide-' + slideIndex);
            if (slideEl) {
                var imgWrap = slideEl.querySelector('.pe-image-slide-img-wrap');
                if (imgWrap) {
                    var blobUrl2 = URL.createObjectURL(file);
                    imgWrap.className = 'pe-image-slide-img-wrap';
                    var preview = document.createElement('img');
                    preview.src = blobUrl2;
                    preview.alt = langStr('pl_slideimage');
                    imgWrap.replaceChildren(preview);
                }
            }
        }

        // Update manifest in memory.
        if (manifest && manifest.slides && manifest.slides[slideIndex]) {
            manifest.slides[slideIndex]._pendingImageFile = true;
        }
    }

    /**
     * Unlock the "listen before advancing" gate for a slide.
     *
     * @param {number} slideIndex Slide the gate belongs to.
     */
    function unlockVoiceoverGate(slideIndex) {
        if (listenedSlides[slideIndex]) {
 return;
}
        listenedSlides[slideIndex] = true;
        if (!isBuilderPreviewMode && cfg.requireVoiceover && slideIndex === currentSlide) {
            var nextBtnEl = document.getElementById('pe-next-btn');
            if (nextBtnEl && currentSlide < totalSlides - 1) {
 nextBtnEl.disabled = !canAdvanceFromSlide(slideIndex, manifest.slides);
}
        }
        refreshAdvanceControls();
    }

    /**
     * Fetch (creating on first use) the Audio element for a slide.
     *
     * Playback state is driven by the element's own play/pause events rather than being
     * assumed after calling play(), because play() is asynchronous and the browser can
     * refuse it.
     *
     * @param  {number} slideIndex Slide index.
     * @param  {object} slide      The slide from the manifest.
     * @return {object} The Audio element.
     */
    function getSlideAudio(slideIndex, slide) {
        if (audioElements[slideIndex]) {
 return audioElements[slideIndex];
}

        var audio = new Audio(slide.voiceoverUrl);
        audioElements[slideIndex] = audio;

        audio.onplay = function() {
            if (slideIndex !== currentSlide) {
 audio.pause(); return;
}
            isPlayingAudio = true;
            audioBlocked[slideIndex] = false;
            updateGlobalAudioBtn(slideIndex);
        };
        audio.onplaying = function() {
 clearTimeout(audio._peTimer);
};
        audio.onwaiting = function() {
            clearTimeout(audio._peTimer);
            audio._peTimer = setTimeout(function() {
                if (slideIndex === currentSlide) {
 audio.onerror();
}
            }, 20000);
        };
        audio.onpause = function() {
            audio._peRequest = (audio._peRequest || 0) + 1;
            clearTimeout(audio._peTimer);
            if (slideIndex !== currentSlide) {
 return;
}
            isPlayingAudio = false;
            updateGlobalAudioBtn(slideIndex);
        };
        audio.onerror = function() {
            clearTimeout(audio._peTimer);
            audio.pause();
            // The narration file is missing or unplayable. Record it so the footer can
            // say so, and release the gate — a broken file must never strand a student
            // on a slide they cannot advance past.
            audioFailed[slideIndex] = true;
            isPlayingAudio = false;
            unlockVoiceoverGate(slideIndex);
            updateGlobalAudioBtn(slideIndex);
        };
        audio.onended = function() {
            clearTimeout(audio._peTimer);
            isPlayingAudio = false;
            unlockVoiceoverGate(slideIndex);
            updateGlobalAudioBtn(slideIndex);
        };

        return audio;
    }

    /**
     *
     * @param {*} slideIndex
     * @param {*} slide
     */
    function toggleAudio(slideIndex, slide) {
        var audio = audioElements[slideIndex];
        if (audio && !audio.paused) {
 audio.pause(); return;
}
        startAudio(slideIndex, slide);
    }
    /**
     *
     * @param {*} slideIndex
     * @param {*} slide
     */
    function startAudio(slideIndex, slide) {
        if (!slide || !slide.voiceoverUrl || slide.narrationOmitted) {
 return;
}

        // Stop any currently playing audio from OTHER slides.
        Object.keys(audioElements).forEach(function(k) {
            var i = parseInt(k, 10);
            if (i !== slideIndex && audioElements[k]) {
                audioElements[k].pause();
                audioElements[k].currentTime = 0;
            }
        });

        var audio = getSlideAudio(slideIndex, slide);
        if (audioFailed[slideIndex]) {
 audio.load(); audioFailed[slideIndex] = false;
}

        if (audio.paused) {
            // FIX-SLIDE1-AUTOPLAY: play() returns a promise, and browsers reject it when
            // no user gesture has happened yet — which is always the case for the first
            // slide on page load. The previous code swallowed that rejection with an
            // empty catch and set isPlayingAudio = true regardless, so slide 1 sat
            // silent while the footer button showed a pause icon, and (because the gate
            // only opens on 'ended') "require voiceover" left Next disabled for good.
            clearTimeout(audio._peTimer);
            audio._peTimer = setTimeout(function() {
                if (slideIndex !== currentSlide) {
 return;
}
                audio.pause();
                audio.onerror();
            }, 20000);
            var playing;
            var requestId = audio._peRequest = (audio._peRequest || 0) + 1;
            try {
 playing = audio.play();
} catch (err) {
 audio.onerror(); return;
}
            if (playing && typeof playing.catch === 'function') {
                // eslint-disable-next-line promise/catch-or-return
                playing.then(function() {
                    // eslint-disable-next-line promise/always-return
                    if (audio._peRequest === requestId) {
 clearTimeout(audio._peTimer);
}
                // eslint-disable-next-line no-empty-function
                }, function() {});
                playing.catch(function(err) {
                    if (audio._peRequest !== requestId) {
 return;
}
                    clearTimeout(audio._peTimer);
                    if (slideIndex !== currentSlide) {
 return;
}
                    isPlayingAudio = false;
                    // AbortError just means a newer play/pause superseded this one.
                    if (!err || err.name !== 'AbortError') {
                        if (err && err.name !== 'NotAllowedError') {
                            audio.onerror();
                        } else {
 audioBlocked[slideIndex] = true;
}
                    }
                    updateGlobalAudioBtn(slideIndex);
                });
            }
        }
        updateGlobalAudioBtn(slideIndex);
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // SLIDE RENDERING
    // ─────────────────────────────────────────────────────────────────────────────
    /**
     * Context for the player_slide template.
     *
     * @param {object} slide slide data
     * @param {number} idx slide index
     * @param {boolean} isBuilderPreview whether the slide is shown in the slide editor
     * @returns {object}
     */
    function slideContext(slide, idx, isBuilderPreview) {
        var context = {
            idx: idx,
            active: idx === currentSlide,
            heading: cxLabel('slide') + ' ' + (idx + 1),
            title: txt(slide.title),
            isbuilder: !!isBuilderPreview,
            standard: false,
            video: false,
            picture: false
        };
        if (slide.type === 'pe-video-slide') {
            context.video = videoContext(slide, isBuilderPreview);
            return context;
        }
        if (slide.type === 'pe-image-slide') {
            context.picture = {
                url: slide.imageUrl || '',
                alt: slide.title || langStr('pl_slideimage'),
                emptytext: isBuilderPreview ? langStr('pl_uploadbelow') : langStr('pl_noimage')
            };
            return context;
        }
        var isKnown = Object.prototype.hasOwnProperty.call(SLIDE_TYPES, slide.type);
        var content = slide.content || {};
        return Object.assign(context, slideImageContext(idx, {
            imageurl: slide.imageUrl || '',
            imagealt: txt(slide.title),
            // eslint-disable-next-line no-nested-ternary
            imageempty: slide.imageUrl ? '' : (isBuilderPreview ? langStr('pl_noimageyet') : langStr('pl_noimage')),
            overlay: !!isBuilderPreview
        }), {
            standard: true,
            cssclass: isKnown ? SLIDE_TYPES[slide.type].css : 'pe-slide-overview',
            noimage: !!slide.noImage, // Honour in both builder AND player modes
            blocks: (isKnown ? SLIDE_TYPES[slide.type].blocks(content, slide)
                : [textBlock('', JSON.stringify(content))]).filter(Boolean)
        });
    }

    /**
     * Context for a YouTube slide.
     *
     * @param {object} slide slide data
     * @param {boolean} isBuilderPreview whether the slide is shown in the slide editor
     * @returns {object}
     */
    function videoContext(slide, isBuilderPreview) {
        var embedUrl = youtubeEmbedUrl(slide.videoUrl || '');
        var isMustWatch = !isBuilderPreview && !!slide.mustWatchVideo;
        if (isMustWatch && embedUrl) {
            // Enablejsapi=1 — allows postMessage events; controls=0 — hides seek bar so students can't skip to end
            embedUrl += (embedUrl.indexOf('?') >= 0 ? '&' : '?') + 'enablejsapi=1&controls=0';
        }
        return {embedurl: embedUrl, mustwatch: isMustWatch};
    }

    // ── Content blocks ──────────────────────────────────────────────────────────
    // Each function returns one block for the player_slide_blocks template, or null when
    // the slide has nothing to show there.

    /**
     * Slide type badge.
     *
     * @param {string} css CSS classes
     * @param {string} iconName icon name
     * @param {string} label text
     * @returns {object}
     */
    function badgeBlock(css, iconName, label) {
        return {badge: {css: css, iconhtml: icon(iconName), label: label}};
    }

    /**
     * One paragraph.
     *
     * @param {string} css CSS class
     * @param {*} value text
     * @param {string} [iconName] icon name
     * @returns {object|null}
     */
    function textBlock(css, value, iconName) {
        return value ? {text: {css: css, iconhtml: iconName ? icon(iconName) : '', value: txt(value)}} : null;
    }

    /**
     * Highlighted sentence.
     *
     * @param {string} css callout style
     * @param {string} iconName icon name
     * @param {*} value text
     * @param {string} [strongtext] text in bold before it
     * @returns {object|null}
     */
    function calloutBlock(css, iconName, value, strongtext) {
        return value ? {callout: {css: css, iconhtml: icon(iconName), strongtext: strongtext || '', value: txt(value)}} : null;
    }

    /**
     * Highlighted heading with text, bullet points or dialogue.
     *
     * @param {string} css callout style
     * @param {string} iconName icon name
     * @param {*} name heading
     * @param {object} [parts] desc (text), points (list of texts) and lines (list of {strongtext, value})
     * @returns {object}
     */
    function panelBlock(css, iconName, name, parts) {
        var points = (parts && parts.points) || [];
        return {panel: {
            css: css,
            iconhtml: icon(iconName),
            name: txt(name),
            desc: txt(parts && parts.desc),
            haspoints: points.length > 0,
            points: points.map(function(point) {
                return {value: txt(point)};
            }),
            lines: ((parts && parts.lines) || []).filter(function(line) {
                return line.value;
            })
        }};
    }

    /**
     * A block that shows a list of items.
     *
     * @param {string} type cards, steps, facts or list
     * @param {Array} items slide data
     * @param {Function} map turns one item of slide data into template context
     * @param {string} [css] list style
     * @returns {object|null}
     */
    function itemsBlock(type, items, map, css) {
        if (!items || !items.length) {
            return null;
        }
        var block = {};
        block[type] = {css: css || '', items: items.map(map)};
        return block;
    }

    /**
     * Icon cards.
     *
     * @param {Array} items slide data
     * @param {string[]} iconNames icons to use in turn for items without their own
     * @param {string} nameKey property holding the heading, or an empty string
     * @param {string} descKey property holding the text
     * @returns {object|null}
     */
    function cardsBlock(items, iconNames, nameKey, descKey) {
        return itemsBlock('cards', items, function(item, i) {
            return {
                iconhtml: icon(item.icon || iconNames[i % iconNames.length]),
                name: txt(nameKey && item[nameKey]),
                desc: txt(item[descKey])
            };
        });
    }

    /**
     * Numbered steps.
     *
     * @param {Array} items slide data
     * @param {string} nameKey property holding the heading, or an empty string
     * @param {string} descKey property holding the text
     * @returns {object|null}
     */
    function stepsBlock(items, nameKey, descKey) {
        return itemsBlock('steps', items, function(item, i) {
            return {num: i + 1, name: txt(nameKey && item[nameKey]), desc: txt(item[descKey])};
        });
    }

    /**
     * List of ticks (check) or crosses (cross).
     *
     * @param {string} css check or cross
     * @param {Array} items slide data
     * @param {Function} map turns one item into {strongtext, value, response}
     * @returns {object|null}
     */
    function listBlock(css, items, map) {
        return itemsBlock('list', items, function(item) {
            return Object.assign({
                iconhtml: icon(css === 'cross' ? 'x' : 'circle-check'),
                strongtext: '',
                value: '',
                response: ''
            }, map(item));
        }, css);
    }

    /**
     * Map a plain text to a list item.
     *
     * @param {*} value text
     * @returns {object}
     */
    function plainItem(value) {
        return {value: txt(value)};
    }

    /**
     * Join the lists of blocks made for each item.
     *
     * @param {Array} items slide data
     * @param {Function} map returns the blocks for one item
     * @returns {Array}
     */
    function eachItem(items, map) {
        return (items || []).reduce(function(blocks, item) {
            return blocks.concat(map(item));
        }, []);
    }

    /**
     * Badge of a product slide.
     *
     * @param {string} name badge style
     * @param {string} iconName icon name
     * @param {string} key language string
     * @returns {object}
     */
    function prodBadge(name, iconName, key) {
        return badgeBlock('pe-prod-badge pe-prod-badge--' + name, iconName, langStr(key));
    }

    /**
     * Badge of a concept slide.
     *
     * @param {string} name badge style
     * @param {string} iconName icon name
     * @param {string} label label name, see cxLabel()
     * @returns {object}
     */
    function cxBadge(name, iconName, label) {
        return badgeBlock('pe-cx-badge pe-cx-badge--' + name, iconName, cxLabel(label));
    }

    // CSS class and content blocks of each slide type.
    var SLIDE_TYPES = {
        'product-overview': {
            css: 'pe-slide-overview',
            blocks: function(c, slide) {
                var factIcons = ['box', 'target', 'star', 'user'];
                return [
                    prodBadge('overview', 'box', 'pl_prod_productoverview'),
                    c.badge && {badge: {css: 'pe-slide-badge', iconhtml: '', label: txt(c.badge)}},
                    textBlock('pe-cx-concept-name', c.productName || slide.productName),
                    textBlock('pe-cx-body-text', c.valueProp),
                    itemsBlock('facts', c.quickFacts, function(fact, i) {
                        return {
                            iconhtml: icon(fact.icon || factIcons[i] || 'star'),
                            label: txt(fact.label),
                            value: txt(fact.value)
                        };
                    })
                ];
            }
        },
        'what-how': {
            css: 'pe-slide-whathow',
            blocks: function(c) {
                return [
                    prodBadge('whathow', 'lightbulb', 'pl_prod_whathow'),
                    c.whatIsIt && panelBlock('definition', 'lightbulb', langStr('pl_prod_whatisit'), {desc: c.whatIsIt}),
                    c.howItWorks && panelBlock('stat', 'settings', langStr('pl_prod_howdoesitwork'), {desc: c.howItWorks}),
                    calloutBlock('role', 'user', c.customerExplanation, langStr('pl_prod_explaintoacustomer'))
                ];
            }
        },
        'key-benefits': {
            css: 'pe-slide-benefits',
            blocks: function(c) {
                return [
                    prodBadge('benefits', 'star', 'pl_prod_keybenefits'),
                    listBlock('check', c.benefits, function(b) {
                        return {strongtext: txt(b.title), value: b.description ? '\u2014 ' + b.description : ''};
                    }),
                    calloutBlock('stat', 'zap', c.talkingPoint, langStr('pl_prod_keytalkingpoint'))
                ];
            }
        },
        'who-for': {
            css: 'pe-slide-whofor',
            blocks: function(c) {
                return [
                    prodBadge('whofor', 'users', 'pl_prod_whoitsfor'),
                    cardsBlock(c.personas, ['user', 'users', 'briefcase', 'target'], 'type', 'description'),
                    calloutBlock('definition', 'check', c.bestFit, langStr('pl_prod_bestfit'))
                ];
            }
        },
        'how-recommend': {
            css: 'pe-slide-recommend',
            blocks: function(c) {
                var needs = c.discoverNeeds || {};
                var match = c.matchBenefits || {};
                var talk = c.conversationExample;
                return [
                    prodBadge('recommend', 'target', 'pl_prod_howtorecommend'),
                    panelBlock('challenge', 'alert', needs.title || langStr('pl_prod_discoverneeds'), {points: needs.points}),
                    panelBlock('fix', 'check', match.title || langStr('pl_prod_matchbenefits'), {points: match.points}),
                    talk && panelBlock('role', 'user', langStr('pl_prod_exampleconversation'), {lines: [
                        {strongtext: langStr('pl_prod_customer'), value: txt(talk.customer)},
                        {strongtext: langStr('pl_prod_you'), value: txt(talk.staff)}
                    ]})
                ];
            }
        },
        'using-product': {
            css: 'pe-slide-using',
            blocks: function(c) {
                return [
                    prodBadge('using', 'settings', 'pl_prod_usingit'),
                    stepsBlock(c.gettingStarted, 'step', 'description'),
                    c.relatedProducts && c.relatedProducts.length && {chips: {
                        heading: langStr('pl_prod_pairwith'),
                        items: c.relatedProducts.map(function(product) {
                            return {value: txt(product.name)};
                        })
                    }},
                    calloutBlock('protip', 'zap', c.staffTip, langStr('pl_prod_stafftip'))
                ];
            }
        },
        'faq': {
            css: 'pe-slide-faq',
            blocks: function(c) {
                return [prodBadge('faq', 'clipboard', 'pl_prod_faq')].concat(eachItem(c.faqs, function(faq) {
                    return [
                        textBlock('pe-cx-component-name pe-cx-question', faq.question, 'bookmark'),
                        textBlock('pe-cx-narrative', faq.answer)
                    ];
                }));
            }
        },
        'handling-objections': {
            css: 'pe-slide-objections',
            blocks: function(c) {
                return [
                    prodBadge('objections', 'alert', 'pl_prod_objections'),
                    listBlock('cross', c.objections, function(o) {
                        return {strongtext: txt(o.objection), response: txt(o.response)};
                    }),
                    calloutBlock('fix', 'check', c.closingLine, langStr('pl_prod_closingline'))
                ];
            }
        },
        'care-maintenance': {
            css: 'pe-slide-care',
            blocks: function(c) {
                return [
                    prodBadge('care', 'tool', 'pl_prod_care'),
                    stepsBlock(c.careSteps, 'action', 'detail'),
                    calloutBlock('definition', 'tool', c.lifespan, langStr('pl_prod_productlife')),
                    calloutBlock('protip', 'zap', c.staffReminder, langStr('pl_prod_staffreminder'))
                ];
            }
        },
        'competitive-advantage': {
            css: 'pe-slide-competitive',
            blocks: function(c) {
                return [
                    prodBadge('competitive', 'target', 'pl_prod_vscompetition'),
                    listBlock('check', c.vsAlternatives, function(v) {
                        return {strongtext: v.competitor ? v.competitor + ':' : '', value: txt(v.ourAdvantage)};
                    }),
                    calloutBlock('stat', 'star', c.uniqueSellingPoint, langStr('pl_prod_uniquesellingpoint')),
                    calloutBlock('role', 'user', c.staffPitch, langStr('pl_prod_staffpitch'))
                ];
            }
        },
        'seasonal-use': {
            css: 'pe-slide-seasonal',
            blocks: function(c) {
                return [
                    prodBadge('seasonal', 'sparkles', 'pl_prod_seasonaluse'),
                    cardsBlock(c.scenarios, ['star', 'target', 'box'], 'situation', 'pitch'),
                    calloutBlock('stat', 'zap', c.peakPeriod, langStr('pl_prod_peaksellingperiod')),
                    calloutBlock('protip', 'sparkles', c.displayTip, langStr('pl_prod_displaytip'))
                ];
            }
        },
        'upsell-bundle': {
            css: 'pe-slide-upsell',
            blocks: function(c) {
                return [
                    prodBadge('upsell', 'sparkles', 'pl_prod_upsell'),
                    cardsBlock(c.upsells, ['star'], 'product', 'reason'),
                    calloutBlock('definition', 'box', c.bundleIdea, langStr('pl_prod_bundleidea')),
                    calloutBlock('role', 'user', c.upsellScript, langStr('pl_prod_upsellscript'))
                ];
            }
        },
        'customer-story': {
            css: 'pe-slide-story',
            blocks: function(c) {
                return [
                    prodBadge('story', 'user', 'pl_prod_customerstory'),
                    textBlock('pe-cx-scenario-title', c.scenario),
                    textBlock('pe-cx-narrative', c.challenge),
                    calloutBlock('fix', 'check', c.solution, langStr('pl_prod_solution')),
                    calloutBlock('result', 'trophy', c.outcome),
                    textBlock('pe-cx-reflection', c.staffUse, 'zap')
                ];
            }
        },
        'troubleshooting': {
            css: 'pe-slide-troubleshoot',
            blocks: function(c) {
                return [prodBadge('troubleshoot', 'tool', 'pl_prod_troubleshooting')].concat(eachItem(c.issues, function(issue) {
                    return [
                        listBlock('cross', [issue.problem], function(problem) {
                            return {strongtext: txt(problem)};
                        }),
                        issue.solution && listBlock('check', [issue.solution], plainItem)
                    ];
                }), calloutBlock('protip', 'zap', c.escalationTip, langStr('pl_prod_whentoescalate')));
            }
        },
        'staff-tips': {
            css: 'pe-slide-stafftips',
            blocks: function(c) {
                return [
                    prodBadge('stafftips', 'zap', 'pl_prod_stafftips'),
                    stepsBlock(c.tips, '', 'tip'),
                    calloutBlock('protip', 'zap', c.proTip, langStr('pl_prod_protip'))
                ];
            }
        },
        // Concept Explainer types
        'cx-introduction': {
            css: 'pe-slide-cx pe-slide-cx-intro',
            blocks: function(c) {
                return [
                    cxBadge('intro', 'lightbulb', 'intro'),
                    textBlock('pe-cx-concept-name', c.conceptName),
                    textBlock('pe-cx-tagline', c.tagline),
                    textBlock('pe-cx-body-text', c.whyItMatters),
                    calloutBlock('stat', 'zap', c.statOrFact),
                    calloutBlock('role', 'user', c.inYourRole)
                ];
            }
        },
        'cx-scenario': {
            css: 'pe-slide-cx pe-slide-cx-scenario',
            blocks: function(c) {
                return [
                    cxBadge('scenario', 'eye', 'scenario'),
                    textBlock('pe-cx-scenario-title', c.scenarioTitle),
                    textBlock('pe-cx-body-text', c.situation),
                    textBlock('pe-cx-narrative', c.whatHappened),
                    calloutBlock('challenge', 'alert', c.challenge),
                    textBlock('pe-cx-reflection', c.reflection, 'edit')
                ];
            }
        },
        'cx-key-concept': {
            css: 'pe-slide-cx pe-slide-cx-keyconcept',
            blocks: function(c) {
                return [
                    cxBadge('concept', 'bookmark', 'keyconcept'),
                    textBlock('pe-cx-concept-name', c.conceptName),
                    calloutBlock('definition', 'lightbulb', c.definition),
                    cardsBlock(c.components, ['star'], 'name', 'description'),
                    textBlock('pe-cx-reflection', c.metaphor, 'zap')
                ];
            }
        },
        'cx-real-example': {
            css: 'pe-slide-cx pe-slide-cx-example',
            blocks: function(c) {
                return [
                    cxBadge('example', 'sparkles', 'example'),
                    textBlock('pe-cx-body-text', c.contextSetting),
                    textBlock('pe-cx-narrative', c.whatTheyDid),
                    listBlock('check', c.behaviours, plainItem),
                    calloutBlock('result', 'trophy', c.result),
                    textBlock('pe-cx-reflection', c.insight, 'edit')
                ];
            }
        },
        'cx-common-mistake': {
            css: 'pe-slide-cx pe-slide-cx-mistake',
            blocks: function(c) {
                return [
                    cxBadge('mistake', 'alert', 'mistake'),
                    textBlock('pe-cx-mistake-label', c.mistakeLabel),
                    textBlock('pe-cx-body-text', c.whatItLooksLike),
                    textBlock('pe-cx-narrative', c.whyItHappens),
                    listBlock('cross', c.impacts, plainItem),
                    calloutBlock('fix', 'check', c.doThisInstead, cxLabel('instead'))
                ];
            }
        },
        'cx-best-practice': {
            css: 'pe-slide-cx pe-slide-cx-practice',
            blocks: function(c) {
                return [
                    cxBadge('practice', 'clipboard', 'practice'),
                    textBlock('pe-cx-concept-name', c.practiceTitle),
                    stepsBlock(c.steps, 'step', 'detail'),
                    calloutBlock('protip', 'zap', c.proTip, cxLabel('protip'))
                ];
            }
        },
        'cx-summary': {
            css: 'pe-slide-cx pe-slide-cx-summary',
            blocks: function(c) {
                return [
                    cxBadge('summary', 'bookmark', 'summary'),
                    textBlock('pe-cx-concept-name', c.conceptName),
                    cardsBlock(c.keyTakeaways, ['check'], '', 'point'),
                    calloutBlock('reflect', 'edit', c.reflectionQuestion),
                    calloutBlock('commit', 'clipboard', c.commitmentPrompt)
                ];
            }
        }
    };

    // ─────────────────────────────────────────────────────────────────────────────
    // UTILITIES
    // ─────────────────────────────────────────────────────────────────────────────
    /**
     *
     * @param {*} slide
     */
    function buildVoiceoverText(slide) {
        return narration.resolve(slide);
    }

    /**
     *
     * @param {*} slide
     */
    // eslint-disable-next-line complexity, no-unused-vars
    function legacyBuildVoiceoverText(slide) {
        // Always use AI-generated voiceoverText when it exists and is non-empty.
        // Only skip it if it begins with a generic "Welcome to this training" style
        // opener — those were produced by older prompt versions and don't match the
        // slide content.  The word-count threshold has been removed: it caused
        // inconsistency by sending some slides through the AI path and others through
        // the content-fallback path, producing different reading styles slide-to-slide.
        // FIX-NARRATION-VERBATIM: always build narration from structural slide fields so
        // the TTS reads exactly what is displayed on screen, not an AI-generated summary.
        var c = slide.content || {};
        var parts = [];

        // Ensure each sentence ends with a period so the TTS engine pauses naturally.
        /**
         *
         * @param {*} text
         */
        function add(text) {
            if (!text) {
 return;
}
            text = String(text).trim();
            if (!text) {
 return;
}
            if (!/[.!?]$/.test(text)) {
 text += '.';
}
            parts.push(text);
        }

        // Slide title — read as the opening sentence
        add(slide.title);

        // Product overview fields
        if (c.productName) {
 add(c.productName);
}
        if (c.valueProp) {
 add(c.valueProp);
}
        if (c.quickFacts && c.quickFacts.length) {
            c.quickFacts.forEach(function(qf) {
                if (qf.label && qf.value) {
 add(qf.label + ': ' + qf.value);
}
            });
        }

        // What / How slide
        if (c.whatIsIt) {
 add(c.whatIsIt);
}
        if (c.howItWorks) {
 add(c.howItWorks);
}
        if (c.customerExplanation) {
 add(c.customerExplanation);
}

        // Key benefits
        if (c.benefits && c.benefits.length) {
            c.benefits.forEach(function(b) {
                if (b.title) {
 add(b.title + (b.description ? '. ' + b.description : ''));
}
            });
        }
        if (c.talkingPoint) {
 add(c.talkingPoint);
}

        // Who it's for
        if (c.personas && c.personas.length) {
            c.personas.forEach(function(p) {
                if (p.type) {
 add(p.type + (p.description ? '. ' + p.description : ''));
}
            });
        }
        if (c.bestFit) {
 add(c.bestFit);
}

        // How to recommend — include section headings for natural structure
        if (c.discoverNeeds) {
            if (c.discoverNeeds.title) {
 add(c.discoverNeeds.title);
}
            if (c.discoverNeeds.points) {
                c.discoverNeeds.points.forEach(function(pt) {
 add(pt);
});
            }
        }
        if (c.matchBenefits) {
            if (c.matchBenefits.title) {
 add(c.matchBenefits.title);
}
            if (c.matchBenefits.points) {
                c.matchBenefits.points.forEach(function(pt) {
 add(pt);
});
            }
        }
        if (c.conversationExample) {
            var ce = c.conversationExample;
            if (ce.customer) {
 add(langStr('pl_narr_customerasks', ce.customer));
}
            if (ce.staff) {
 add(langStr('pl_narr_yourespond', ce.staff));
}
        }

        // Using the product
        if (c.gettingStarted && c.gettingStarted.length) {
            c.gettingStarted.forEach(function(s) {
                if (s.step) {
 add(s.step + (s.description ? '. ' + s.description : ''));
}
            });
        }
        if (c.relatedProducts && c.relatedProducts.length) {
            var names = c.relatedProducts.map(function(r) {
 return r.name || '';
}).filter(Boolean);
            if (names.length) {
 add(langStr('pl_narr_pairwith', names.join(', ')));
}
        }
        if (c.staffTip) {
 add(c.staffTip);
}

        // FAQ
        if (c.faqs && c.faqs.length) {
            c.faqs.forEach(function(f) {
                if (f.question) {
 add(f.question);
}
                if (f.answer) {
 add(f.answer);
}
            });
        }

        // Handling objections
        if (c.objections && c.objections.length) {
            c.objections.forEach(function(o) {
                if (o.objection) {
 add(o.objection);
}
                if (o.response) {
 add(o.response);
}
            });
        }
        if (c.closingLine) {
 add(c.closingLine);
}

        // Care & maintenance
        if (c.careSteps && c.careSteps.length) {
            c.careSteps.forEach(function(s) {
                if (s.action) {
 add(s.action + (s.detail ? '. ' + s.detail : ''));
}
            });
        }
        if (c.lifespan) {
 add(c.lifespan);
}
        if (c.staffReminder) {
 add(c.staffReminder);
}

        // Competitive advantage
        if (c.vsAlternatives && c.vsAlternatives.length) {
            c.vsAlternatives.forEach(function(v) {
                if (v.ourAdvantage) {
 add(v.ourAdvantage);
}
            });
        }
        if (c.uniqueSellingPoint) {
 add(c.uniqueSellingPoint);
}
        if (c.staffPitch) {
 add(c.staffPitch);
}

        // Seasonal use
        if (c.scenarios && c.scenarios.length) {
            c.scenarios.forEach(function(s) {
                if (s.situation) {
 add(s.situation + (s.pitch ? '. ' + s.pitch : ''));
}
            });
        }
        if (c.peakPeriod) {
 add(c.peakPeriod);
}
        if (c.displayTip) {
 add(c.displayTip);
}

        // Upsell & bundle
        if (c.upsells && c.upsells.length) {
            c.upsells.forEach(function(u) {
                if (u.product) {
 add(u.product + (u.reason ? '. ' + u.reason : ''));
}
            });
        }
        if (c.bundleIdea) {
 add(c.bundleIdea);
}
        if (c.upsellScript) {
 add(c.upsellScript);
}

        // Customer story
        if (c.scenario) {
 add(c.scenario);
}
        if (c.challenge) {
 add(c.challenge);
}
        if (c.solution) {
 add(c.solution);
}
        if (c.outcome) {
 add(c.outcome);
}
        if (c.staffUse) {
 add(c.staffUse);
}

        // Troubleshooting
        if (c.issues && c.issues.length) {
            c.issues.forEach(function(iss) {
                if (iss.problem) {
 add(iss.problem);
}
                if (iss.solution) {
 add(iss.solution);
}
            });
        }
        if (c.escalationTip) {
 add(c.escalationTip);
}

        // Staff tips
        if (c.tips && c.tips.length) {
            c.tips.forEach(function(t) {
 if (t.tip) {
 add(t.tip);
}
});
        }
        if (c.proTip) {
 add(c.proTip);
}

        // ── Concept Explainer (cx-*) fields ─────────────────────────────────
        // cx-introduction
        if (c.tagline) {
 add(c.tagline);
}
        if (c.whyItMatters) {
 add(c.whyItMatters);
}
        if (c.statOrFact) {
 add(c.statOrFact);
}
        if (c.inYourRole) {
 add(c.inYourRole);
}

        // Cx-scenario
        if (c.scenarioTitle) {
 add(c.scenarioTitle);
}
        if (c.situation) {
 add(c.situation);
}
        if (c.whatHappened) {
 add(c.whatHappened);
}
        if (c.challenge) {
 add(c.challenge);
}
        if (c.reflection) {
 add(c.reflection);
}

        // Cx-key-concept
        if (c.definition) {
 add(c.definition);
}
        if (c.components && c.components.length) {
            c.components.forEach(function(comp) {
                if (comp.name) {
 add(comp.name + (comp.description ? '. ' + comp.description : ''));
}
            });
        }
        if (c.metaphor) {
 add(c.metaphor);
}

        // Cx-real-example
        if (c.contextSetting) {
 add(c.contextSetting);
}
        if (c.whatTheyDid) {
 add(c.whatTheyDid);
}
        if (c.behaviours && c.behaviours.length) {
            c.behaviours.forEach(function(b) {
 if (b) {
 add(b);
}
});
        }
        if (c.result) {
 add(c.result);
}
        if (c.insight) {
 add(c.insight);
}

        // Cx-common-mistake
        if (c.mistakeLabel) {
 add(c.mistakeLabel);
}
        if (c.whatItLooksLike) {
 add(c.whatItLooksLike);
}
        if (c.whyItHappens) {
 add(c.whyItHappens);
}
        if (c.impacts && c.impacts.length) {
            c.impacts.forEach(function(imp) {
 if (imp) {
 add(imp);
}
});
        }
        if (c.doThisInstead) {
 add(c.doThisInstead);
}

        // Cx-best-practice
        if (c.practiceTitle) {
 add(c.practiceTitle);
}
        if (c.steps && c.steps.length) {
            c.steps.forEach(function(s) {
                if (s.step) {
 add(s.step + (s.detail ? '. ' + s.detail : ''));
}
            });
        }

        // Cx-summary
        if (c.keyTakeaways && c.keyTakeaways.length) {
            c.keyTakeaways.forEach(function(t) {
 if (t && t.point) {
 add(t.point);
}
});
        }
        if (c.reflectionQuestion) {
 add(c.reflectionQuestion);
}
        if (c.commitmentPrompt) {
 add(c.commitmentPrompt);
}

        // Join with double-space so TTS engines that use whitespace heuristics
        // treat each sentence as a distinct utterance with a natural pause.
        return parts.join('  ');
    }

    /**
     * Call one of the plugin's external functions through core/ajax.
     *
     * The function is named after queryParams.action (mod_productexplainer_<action>). Its
     * reply is the action's JSON object, handed to onSuccess unchanged; a Moodle exception
     * (no permission, expired session) goes to onError with its message.
     *
     * @param {string} url unused, kept so the existing call sites stay readable
     * @param {Object} queryParams action and cmid
     * @param {string} body request data as a JSON string
     * @param {Function} onSuccess called with the decoded reply
     * @param {Function} onError called with an error message
     */
    function ajaxPost(url, queryParams, body, onSuccess, onError) {
        Ajax.call([{
            methodname: 'mod_productexplainer_' + queryParams.action,
            args: {cmid: parseInt(queryParams.cmid, 10), data: body || '{}'},
        }])[0].then(function(response) {
            var data;
            try {
                data = JSON.parse(response.json);
            } catch (e) {
                onError(langStr('pl_invalidjson'));
                return null;
            }
            onSuccess(data);
            return null;
        }).catch(function(ex) {
            onError((ex && (ex.message || ex.error)) || langStr('pl_networkerror'));
        });
    }

    /**
     *
     * @param {*} containerId
     * @param {*} msg
     * @param {*} type
     */
    function showStatus(containerId, msg, type) {
        var el = document.getElementById(containerId);
        if (el) {
            setStatus(el, type, msg, false);
        }
    }

    /**
     * Show one status message in an element.
     *
     * @param {HTMLElement} el element whose contents are replaced
     * @param {string} type info, success or error
     * @param {string} message the message, as text
     * @param {boolean} busy whether to show a spinner before it
     */
    function setStatus(el, type, message, busy) {
        var box = document.createElement('div');
        box.className = 'pe-status-msg pe-status-' + (type === 'error' || type === 'success' ? type : 'info');
        if (busy) {
            box.innerHTML = spinner();
        }
        box.appendChild(document.createTextNode(message));
        el.replaceChildren(box);
    }

    /**
     *
     * @param {*} str
     */
    function escHtml(str) {
        // eslint-disable-next-line no-eq-null
        if (str == null) {
 return '';
}
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    /**
     *
     */
    function spinner() {
        return '<svg class="pe-spinner" style="width:16px;height:16px;display:inline-block;vertical-align:middle;margin-right:6px;border-width:2px;" viewBox="0 0 24 24"></svg>';
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // QUIZ — end-of-slides knowledge check
    // ─────────────────────────────────────────────────────────────────────────────

    /**
     *
     */
    function getQuizAudioCtx() {
        if (!quizAudioCtx) {
            quizAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        return quizAudioCtx;
    }

    /**
     *
     */
    function playQuizCorrectSound() {
        try {
            var ctx = getQuizAudioCtx();
            var osc = ctx.createOscillator(); var gain = ctx.createGain();
            osc.connect(gain); gain.connect(ctx.destination);
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            osc.frequency.setValueAtTime(1108.73, ctx.currentTime + 0.1);
            osc.type = 'sine';
            gain.gain.setValueAtTime(0.3, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
            osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.4);
        // eslint-disable-next-line no-empty
        } catch (e) {}
    }

    /**
     *
     */
    function playQuizIncorrectSound() {
        try {
            var ctx = getQuizAudioCtx();
            var osc = ctx.createOscillator(); var gain = ctx.createGain();
            osc.connect(gain); gain.connect(ctx.destination);
            osc.frequency.setValueAtTime(220, ctx.currentTime);
            osc.frequency.setValueAtTime(165, ctx.currentTime + 0.1);
            osc.type = 'sawtooth';
            gain.gain.setValueAtTime(0.25, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
            osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.3);
        // eslint-disable-next-line no-empty
        } catch (e) {}
    }

    /**
     *
     */
    function playQuizFanfare() {
        try {
            var ctx = getQuizAudioCtx();
            var notes = [523.25, 659.25, 783.99, 1046.50];
            var delay = 0;
            notes.forEach(function(freq) {
                var osc = ctx.createOscillator(); var gain = ctx.createGain();
                osc.connect(gain); gain.connect(ctx.destination);
                osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
                osc.type = 'sine';
                gain.gain.setValueAtTime(0, ctx.currentTime + delay);
                gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + delay + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + 0.4);
                osc.start(ctx.currentTime + delay); osc.stop(ctx.currentTime + delay + 0.4);
                delay += 0.15;
            });
            setTimeout(function() {
                notes.forEach(function(freq) {
                    var osc = ctx.createOscillator(); var gain = ctx.createGain();
                    osc.connect(gain); gain.connect(ctx.destination);
                    osc.frequency.setValueAtTime(freq, ctx.currentTime);
                    osc.type = 'sine';
                    gain.gain.setValueAtTime(0.15, ctx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
                    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.8);
                });
            }, 700);
        // eslint-disable-next-line no-empty
        } catch (e) {}
    }

    /**
     *
     * @param {*} container
     */
    function launchQuizConfetti(container) {
        var colors = ['#667eea', '#764ba2', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6'];
        for (var i = 0; i < 130; i++) {
            var p = document.createElement('div');
            p.className = 'pe-confetti-piece';
            p.style.left = Math.random() * 100 + '%';
            p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            p.style.animationDelay = (Math.random() * 2.5) + 's';
            p.style.animationDuration = (Math.random() * 2 + 2) + 's';
            p.style.width = (Math.random() > 0.5 ? 8 : 10) + 'px';
            p.style.height = (Math.random() > 0.5 ? 8 : 12) + 'px';
            if (Math.random() > 0.5) {
 p.style.borderRadius = '50%';
}
            container.appendChild(p);
        }
        setTimeout(function() {
            var pieces = container.querySelectorAll('.pe-confetti-piece');
            for (var j = 0; j < pieces.length; j++) {
 pieces[j].remove();
}
        }, 5500);
    }

    // Stop any in-flight configured-voice quiz narration and its playback timers.
    // Incrementing quizTtsGenId here invalidates any AJAX call that is still
    // in-flight from the previous speakQuizText() call.  Without this, if the
    // user advances to the results screen before the explanation AJAX resolves,
    // that stale audio would play over the results screen.
    /**
     *
     */
    function stopQuizAudio() {
        quizTtsGenId++;
        clearTimeout(quizPlaybackTimer);
        clearTimeout(quizStartTimer);
        var notice = document.getElementById('pe-quiz-audio-error');
        if (notice) {
 notice.remove();
}
        if (quizCurrentAudio) {
            quizCurrentAudio.onended = quizCurrentAudio.onerror = null;
            quizCurrentAudio.pause();
            quizCurrentAudio = null;
        }
        if (quizAudioUrl) {
 URL.revokeObjectURL(quizAudioUrl); quizAudioUrl = null;
}
    }

    // Primary TTS function — uses the Chirp3-HD voice configured in the
    // activity settings (cfg.voiceStyle + cfg.voiceLanguage), with no browser substitute.
    // quizTtsGenId guards against stale AJAX responses from a previous question
    // arriving after the player has already advanced to the next question.
    /**
     *
     * @param {*} text
     * @param {*} onEnd
     */
    function speakQuizText(text, onEnd) {
        stopQuizAudio();
        if (!text) {
 if (onEnd) {
 onEnd();
} return;
}
        var genId = quizTtsGenId;
        var audio = null;
        var finished = false;
        /**
         *
         */
        function complete() {
            if (finished || genId !== quizTtsGenId) {
 return;
}
            finished = true;
            clearTimeout(quizPlaybackTimer);
            var notice = document.getElementById('pe-quiz-audio-error');
            if (notice) {
 notice.remove();
}
            if (audio) {
 audio.onended = audio.onerror = null; audio.pause();
}
            if (quizAudioUrl) {
 URL.revokeObjectURL(quizAudioUrl); quizAudioUrl = null;
}
            quizCurrentAudio = null;
            if (onEnd) {
 onEnd();
}
        }
        /**
         *
         * @param {*} message
         */
        function failure(message) {
            if (finished || genId !== quizTtsGenId) {
 return;
}
            clearTimeout(quizPlaybackTimer);
            clearQuizNextTimer();
            var overlay = document.getElementById('pe-quiz-overlay');
            if (!overlay) {
 return;
}
            var notice = document.getElementById('pe-quiz-audio-error');
            if (!notice) {
                notice = document.createElement('div');
                notice.id = 'pe-quiz-audio-error';
                notice.className = 'pe-status-msg pe-status-error';
                notice.setAttribute('role', 'alert');
                overlay.appendChild(notice);
            }
            notice.innerHTML = '<p>' + escHtml(message) + '</p><button type="button" class="pe-btn pe-btn-secondary pe-btn-sm" id="pe-quiz-audio-retry">' + langStr('pl_retrynarration') + '</button> '
                + '<button type="button" class="pe-btn pe-btn-secondary pe-btn-sm" id="pe-quiz-audio-continue">' + langStr('pl_continuewithout') + '</button>';
            document.getElementById('pe-quiz-audio-retry').onclick = function() {
                notice.remove();
                if (audio) {
 audio.load(); play();
// eslint-disable-next-line no-alert
} else if (window.confirm(langStr('pl_quizretryconfirm', voiceCost()))) {
                    speakQuizText(text, onEnd);
                } else {
 failure(message);
}
            };
            document.getElementById('pe-quiz-audio-continue').onclick = complete;
        }
        /**
         *
         */
        function play() {
            if (genId !== quizTtsGenId || finished) {
 return;
}
            audio.onended = complete;
            audio.onerror = function() {
 failure(langStr('pl_quizaudio_noplay'));
};
            quizPlaybackTimer = setTimeout(function() {
                failure(langStr('pl_quizaudio_unfinished'));
            }, 180000);
            try {
                var result = audio.play();
                if (result && result.catch) {
 result.catch(function() {
                    failure(langStr('pl_quizaudio_blocked'));
                });
}
            } catch (e) {
 failure(langStr('pl_quizaudio_nostart'));
}
        }
        if (!cfg.ajaxUrl || !cfg.sesskey || !cfg.cmid || isBuilderPreviewMode) {
            failure(langStr('pl_quizaudio_unavailable'));
            return;
        }
        ajaxPost(cfg.ajaxUrl, {action: 'generate_quiz_tts', sesskey: cfg.sesskey, cmid: cfg.cmid},
            JSON.stringify({text: text, language: cfg.voiceLanguage || 'en-AU',
                voice: (manifest && manifest.voiceStyle) || cfg.voiceStyle || 'Zephyr'}),
            function(data) {
                if (genId !== quizTtsGenId || finished) {
 return;
}
                if (!data || !data.success || !data.audioContent) {
                    failure((data && data.error) || langStr('pl_quizaudio_genfailed', voiceCost()));
                    return;
                }
                try {
                    var bytes = Uint8Array.from(atob(data.audioContent), function(c) {
 return c.charCodeAt(0);
});
                    quizAudioUrl = URL.createObjectURL(new Blob([bytes], {type: data.audioType || 'audio/ogg'}));
                    audio = new Audio(quizAudioUrl);
                    quizCurrentAudio = audio;
                    play();
                } catch (e) {
 failure(langStr('pl_quizaudio_unreadable', voiceCost()));
}
            }, function(err) {
                failure(langStr('pl_quizaudio_reqfailed', {error: err, cost: voiceCost()}));
            });
    }

    /**
     * FIX-QUIZCOUNT-DROPPED (client safety net).
     * Make the generated manifest honour the number of questions the teacher asked for.
     * If the generator returns more, trim the extras. If it returns fewer, we cannot
     * invent them — so say so plainly rather than silently showing the wrong number.
     *
     * @param  {object} m        The generated manifest.
     * @param  {number} wanted   Questions the teacher requested.
     * @return {string} HTML-safe suffix to append to the status message ('' if exact).
     */
    function reconcileQuizCount(m, wanted) {
        if (!m || !Array.isArray(m.quizQuestions)) {
 return '';
}
        var got = m.quizQuestions.length;
        if (!wanted || got === wanted) {
 return '';
}
        if (got > wanted) {
            m.quizQuestions = m.quizQuestions.slice(0, wanted);
            return '';
        }
        return ' ' + langStr('pl_quizshort', {got: got, wanted: wanted});
    }

    /**
     * Whether the quiz overlay is currently on screen.
     *
     * Slide navigation (keyboard, swipe) must be inert while it is, or it re-enters
     * showQuiz() and destroys the run in progress.
     *
     * @return {boolean}
     */
    function isQuizOpen() {
        var o = document.getElementById('pe-quiz-overlay');
        return !!(o && o.style.display && o.style.display !== 'none');
    }

    /**
     * Cancel the pending "re-enable Next" safety timer.
     *
     * The timer is keyed to the button id, which every question reuses, so a timer left
     * over from a previous question would otherwise enable Next on the current one before
     * its feedback had finished playing.
     */
    function clearQuizNextTimer() {
        if (quizNextTimer) {
            clearTimeout(quizNextTimer);
            quizNextTimer = null;
        }
    }

    // FEAT-PASS-MARK-WIRED: single source of truth for the pass mark.
    // When the teacher has enabled the "pass the knowledge quiz" completion rule we use
    // the percentage they configured (completionquizpercent). Otherwise there is no
    // teacher-set threshold, so we fall back to 80% — the value the UI used to hardcode.
    /**
     *
     */
    function getQuizPassMark() {
        var pct = parseInt(cfg.completionQuizPct, 10);
        if (cfg.completionQuiz && !isNaN(pct) && pct > 0 && pct <= 100) {
 return pct;
}
        return 80;
    }

    // Real question index currently on screen.
    /**
     *
     */
    function currentQuizIdx() {
        return quizOrder.length ? quizOrder[quizCurrentQ] : 0;
    }

    // Score is always counted across the WHOLE quiz, not just the questions in this run.
    /**
     *
     */
    function recalcQuizScore() {
        var n = 0;
        for (var i = 0; i < quizQuestions.length; i++) {
            if (quizResultMap[i] === true) {
 n++;
}
        }
        quizScore = n;
        return n;
    }

    // Indices of every question not yet answered correctly.
    /**
     *
     */
    function getWrongQuizIdx() {
        var out = [];
        for (var i = 0; i < quizQuestions.length; i++) {
            if (quizResultMap[i] !== true) {
 out.push(i);
}
        }
        return out;
    }

    /**
     * Open the quiz.
     * @param {boolean} retryWrongOnly When true, re-present only the questions the
     *        student has not yet answered correctly, keeping their existing score.
     */
    function showQuiz(retryWrongOnly) {
        if (!canAdvanceFromSlide(currentSlide, manifest.slides)) {
 return;
}
        if (isBuilderPreviewMode) {
 return;
}
        if (!quizQuestions.length) {
 return;
}

        // Stop any slide audio and any in-progress quiz audio (e.g. retake mid-read)
        Object.keys(audioElements).forEach(function(k) {
            if (audioElements[k]) {
 audioElements[k].pause(); audioElements[k].currentTime = 0;
}
        });
        stopQuizAudio();
        isPlayingAudio = false;

        quizRetryMode = (retryWrongOnly === true);

        if (quizRetryMode) {
            // Keep quizResultMap and attemptAnswers — only the wrong ones are re-asked.
            quizOrder = getWrongQuizIdx();
            if (!quizOrder.length) {
 showQuizResults(); return;
}
        } else {
            // Full run: wipe every remembered outcome and start from question 1.
            quizResultMap = {};
            quizOrder = [];
            for (var i = 0; i < quizQuestions.length; i++) {
 quizOrder.push(i);
}
            attemptAnswers = [];
            attemptStartTime = Date.now();
            // Must clear too, or a pass recorded before a retake stays true for the whole
            // of the new run and leaves the certificate gate open.
            quizPassed = false;
            quizAttemptSaved = false;
        }
        clearQuizNextTimer();

        quizCurrentQ = 0;
        quizSelected = null;
        quizAnswered = false;
        recalcQuizScore();

        var overlay = document.getElementById('pe-quiz-overlay');
        if (!overlay) {
 return;
}
        overlay.style.display = 'flex';

        // A retry goes straight to the first outstanding question — the student has
        // already seen the intro splash, and re-showing it just adds a click.
        if (quizRetryMode) {
            renderQuizQuestion(0);
        } else {
            renderQuizSplash();
        }
    }

    /**
     *
     */
    function renderQuizSplash() {
        var overlay = document.getElementById('pe-quiz-overlay');
        if (!overlay) {
 return;
}
        renderInto(overlay, 'player_quiz_intro', {
            topic: txt(manifest && (manifest.productName || manifest.conceptName || manifest.topic)),
            total: quizQuestions.length,
            // FEAT-PASS-MARK-WIRED: show the teacher's actual pass mark, not a hardcoded 80%.
            passmark: getQuizPassMark()
        }).then(function(shown) {
            if (shown) {
                document.getElementById('pe-quiz-start-btn').addEventListener('click', function() {
                    renderQuizQuestion(0);
                });
            }
            return shown;
        }).catch(Notification.exception);
    }

    /**
     *
     * @param {*} idx
     */
    function renderQuizQuestion(idx) {
        var overlay = document.getElementById('pe-quiz-overlay');
        if (!overlay) {
 return;
}
        // Reset per-question state so options are selectable on every new question.
        quizAnswered = false;
        quizSelected = null;
        clearQuizNextTimer();
        // `idx` is a position within quizOrder, which in a retry run holds only the
        // question indices the student still has to get right.
        quizCurrentQ = idx;
        var realIdx = currentQuizIdx();
        var q = quizQuestions[realIdx];
        if (!q) {
 showQuizResults(); return;
}
        var runTotal = quizOrder.length;
        var letters = ['A', 'B', 'C', 'D'];
        renderInto(overlay, 'player_quiz_question', {
            // Progress reflects questions completed, so the bar reaches 100% on the last one.
            progress: Math.round(((idx + 1) / runTotal) * 100),
            countericon: icon(quizRetryMode ? 'zap' : 'clipboard'),
            counter: quizRetryMode
                ? langStr('pl_quiz_retrycounter', {n: idx + 1, total: runTotal, q: realIdx + 1})
                : langStr('pl_quiz_counter', {n: idx + 1, total: runTotal}),
            score: langStr('pl_quiz_scorebadge', {score: quizScore, total: quizQuestions.length}),
            question: txt(q.question),
            options: (q.options || []).map(function(opt, i) {
                var value = String(opt || '').replace(/\.\s*$/, '').trim();
                return {
                    index: i,
                    // Letters only cover A-D; a 5th or later option gets a number.
                    letter: letters[i] || String(i + 1),
                    value: value.charAt(0).toUpperCase() + value.slice(1)
                };
            }),
            islast: idx === runTotal - 1
        }).then(function(shown) {
            if (shown) {
                bindQuizOptions();
            }
            return shown;
        }).catch(Notification.exception);
        var qText = q.question || '';
        if (qText) {
 quizStartTimer = setTimeout(function() {
 speakQuizText(qText);
}, 50);
}
    }

    /**
     *
     */
    function bindQuizOptions() {
        var opts = document.querySelectorAll('.pe-quiz-option');
        for (var i = 0; i < opts.length; i++) {
            opts[i].addEventListener('click', onQuizOptionClick);
        }
        var cb = document.getElementById('pe-quiz-check-btn');
        if (cb) {
 cb.addEventListener('click', checkQuizAnswer);
}
        var nb = document.getElementById('pe-quiz-next-btn');
        if (nb) {
 nb.addEventListener('click', advanceQuiz);
}
    }

    /**
     *
     * @param {*} e
     */
    function onQuizOptionClick(e) {
        if (quizAnswered) {
 return;
}
        var el = e.currentTarget;
        var idx = parseInt(el.getAttribute('data-index'), 10);
        var opts = document.querySelectorAll('.pe-quiz-option');
        for (var i = 0; i < opts.length; i++) {
 opts[i].classList.remove('pe-quiz-option--selected');
}
        el.classList.add('pe-quiz-option--selected');
        quizSelected = idx;
        var cb = document.getElementById('pe-quiz-check-btn');
        if (cb) {
 cb.disabled = false;
}
    }

    /**
     *
     */
    // eslint-disable-next-line complexity
    function checkQuizAnswer() {
        if (quizSelected === null || quizAnswered) {
 return;
}
        quizAnswered = true;
        var realIdx = currentQuizIdx();
        var q = quizQuestions[realIdx];
        var correct = q.correctAnswer;
        var isOk = (quizSelected === correct);
        var letters = ['A', 'B', 'C', 'D'];

        // Remember the outcome against the REAL question index so a later "retry the
        // ones I got wrong" run updates this question rather than appending a duplicate.
        quizResultMap[realIdx] = isOk;

        // Record answer for reporting payload — replace any earlier answer to the same
        // question so a retry reports the student's final answer, not both attempts.
        if (!isBuilderPreviewMode) {
            var rec = {
                qidx:        realIdx,
                qtext:       (q && q.question ? q.question : '').slice(0, 255),
                selectedidx: quizSelected,
                correctidx:  correct,
                iscorrect:   isOk ? 1 : 0
            };
            var replaced = false;
            for (var ai = 0; ai < attemptAnswers.length; ai++) {
                if (attemptAnswers[ai].qidx === realIdx) {
 // eslint-disable-next-line max-statements-per-line
 attemptAnswers[ai] = rec; replaced = true; break;
}
            }
            if (!replaced) {
 attemptAnswers.push(rec);
}
        }

        recalcQuizScore();
        if (isOk) {
 playQuizCorrectSound();
} else {
 playQuizIncorrectSound();
}

        // Style option cards
        var opts = document.querySelectorAll('.pe-quiz-option');
        for (var i = 0; i < opts.length; i++) {
            opts[i].classList.add('pe-quiz-option--disabled');
            if (i === correct) {
 opts[i].classList.add('pe-quiz-option--correct');
} else if (i === quizSelected && !isOk) {
 opts[i].classList.add('pe-quiz-option--incorrect');
}
        }

        // Show feedback panel
        var fb = document.getElementById('pe-quiz-feedback');
        if (fb) {
            var resultText = isOk ? langStr('pl_quiz_correct')
                : langStr('pl_quiz_correctansweris', letters[correct] || String((correct || 0) + 1));
            renderInto(fb, 'player_quiz_feedback', {
                correct: isOk,
                heading: resultText,
                explanation: txt(q.explanation)
            }).then(function(shown) {
                if (shown) {
                    fb.style.display = 'block';
                    // Animate feedback in
                    setTimeout(function() {
                        fb.classList.add('pe-quiz-feedback--visible');
                    }, 10);
                }
                return shown;
            }).catch(Notification.exception);

            // Speak explanation — if incorrect, re-enable Next only after speech ends
            speakQuizText(resultText + ' ' + (q.explanation || ''), !isOk ? function() {
                var nbEl = document.getElementById('pe-quiz-next-btn');
                if (nbEl) {
 nbEl.disabled = false;
}
            } : null);
            // Failure offers explicit Retry / Continue; no silent timer skip.
        }

        // Swap buttons — for incorrect answers, Next stays disabled until voiceover ends
        var cb = document.getElementById('pe-quiz-check-btn');
        var nb = document.getElementById('pe-quiz-next-btn');
        if (cb) {
 cb.style.display = 'none';
}
        if (nb) {
            nb.style.display = '';
            if (!isOk) {
 nb.disabled = true;
}
        }
    }

    /**
     *
     */
    function advanceQuiz() {
        stopQuizAudio();
        clearQuizNextTimer();
        // QuizCurrentQ walks quizOrder, which is the full question list on a normal run
        // and only the outstanding questions on a "retry incorrect" run.
        if (quizCurrentQ + 1 < quizOrder.length) {
            renderQuizQuestion(quizCurrentQ + 1);
        } else {
            showQuizResults();
        }
    }

    /**
     *
     */
    // eslint-disable-next-line complexity
    function showQuizResults() {
        var overlay = document.getElementById('pe-quiz-overlay');
        if (!overlay) {
 return;
}
        recalcQuizScore();
        var total = quizQuestions.length;
        var pct = total ? Math.round((quizScore / total) * 100) : 0;
        var incorrect = total - quizScore;
        var isPerfect = (pct === 100);
        // FEAT-PASS-MARK-WIRED: everything celebratory below is gated on the teacher's
        // configured pass mark instead of the old hardcoded 60% / 80% literals.
        var passMark = getQuizPassMark();
        var passed = (pct >= passMark);
        quizPassed = passed;
        var wrongIdx = getWrongQuizIdx();

        // Report rich attempt data to server for completion tracking (fire-and-forget).
        if (!isBuilderPreviewMode) {
            // FIX-DWELL-INFLATION: finalise the last slide's dwell time ONCE, on the first
            // results screen of this sitting. slideEntryTime is not touched by the quiz
            // overlay, so recomputing it on a retry's results screen would charge the
            // final slide with the entire quiz + results-reading + retry duration, and
            // overwrite the honest first value.
            if (!quizAttemptSaved && slideEntryTime > 0 && lastSlideIdx >= 0) {
                var secsOnLast = Math.round((Date.now() - slideEntryTime) / 1000);
                var ls = manifest && manifest.slides && manifest.slides[lastSlideIdx];
                attemptSlideTimes[lastSlideIdx] = {
                    idx:   lastSlideIdx,
                    type:  ls ? (ls.type || ls.slideType || '') : '',
                    title: ls ? (ls.title || ls.productName || ls.conceptName || langStr('pl_slide_n', lastSlideIdx + 1)) : langStr('pl_slide_n', lastSlideIdx + 1),
                    secs:  secsOnLast
                };
            }
            var totalTimeSecs = Math.round((Date.now() - attemptStartTime) / 1000);
            // FIX-DUPLICATE-SLIDETIMES: only the first save of a sitting carries the
            // per-slide dwell data. A retry produces a second attempt row, and re-sending
            // the identical slide times would double-count every slide in the teacher's
            // "average time per slide" chart.
            var slideTimesArr = quizAttemptSaved ? [] : Object.keys(attemptSlideTimes).map(function(k) {
                return attemptSlideTimes[k];
            });
            quizAttemptSaved = true;
            ajaxPost(
                cfg.ajaxUrl,
                {action: 'save_attempt', cmid: cfg.cmid, sesskey: cfg.sesskey},
                JSON.stringify({
                    score:         pct,
                    route:         manifest ? (manifest.mode || 'product') : 'product',
                    slidecount:    manifest && manifest.slides ? manifest.slides.length : 0,
                    questioncount: quizQuestions.length,
                    timetaken:     totalTimeSecs,
                    slidetimes:    slideTimesArr,
                    answers:       attemptAnswers
                }),
                // eslint-disable-next-line no-empty-function
                function() {},
                // eslint-disable-next-line no-empty-function
                function() {}
            );
        }

        if (passed) {
 playQuizFanfare();
}

        // Ring: r=54, circumference ≈ 339
        var circ = 339;
        var offset = circ - (circ * pct / 100);

        var tier, title, message;
        if (isPerfect) {
            tier = 'perfect'; title = langStr('pl_res_perfect');
            message = langStr('pl_res_perfect_msg');
        } else if (passed) {
            tier = 'excellent'; title = langStr('pl_res_passed');
            message = langStr('pl_res_passed_msg', {pct: pct, pass: passMark});
        } else if (incorrect === 1) {
            tier = 'needs-work'; title = langStr('pl_res_close');
            message = langStr('pl_res_close_msg', {pct: pct, pass: passMark});
        } else {
            tier = 'needs-work'; title = langStr('pl_res_notyet');
            message = langStr('pl_res_notyet_msg', {pct: pct, pass: passMark, wrong: incorrect});
        }

        renderInto(overlay, 'player_quiz_results', {
            tier: tier,
            isperfect: isPerfect,
            gradientid: isPerfect ? 'peGradPerfect' : 'peGradScore',
            offset: offset,
            percent: pct,
            heading: title,
            message: message,
            correct: quizScore,
            incorrect: incorrect,
            total: total,
            passmarknote: langStr('pl_res_passmark', passMark),
            // FEAT-QUIZ-RETRY-WRONG: the main button re-answers only the outstanding
            // questions; a full retake is still available as a second option.
            retrylabel: wrongIdx.length === 1 ? langStr('pl_res_retryone')
                : (wrongIdx.length && langStr('pl_res_retrymany', wrongIdx.length)),
            // Certificate is only offered once the student has actually passed.
            showcertificate: !!cfg.enableCertificate && passed
        }).then(function(shown) {
            if (shown) {
                quizResultsDrawn(offset, passed);
            }
            return shown;
        }).catch(Notification.exception);
    }

    /**
     * Animate and connect a results screen that has just been drawn.
     *
     * @param {number} offset how much of the score ring stays empty
     * @param {boolean} passed whether the pass mark was met
     */
    function quizResultsDrawn(offset, passed) {

        // FEAT-PASS-MARK-WIRED: confetti only for a genuine pass. Previously this fired
        // at a hardcoded 60%, so a student who failed a 100%-pass-mark quiz still got a
        // celebration.
        var confWrap = document.getElementById('pe-quiz-confetti-wrap');
        if (confWrap && passed) {
 launchQuizConfetti(confWrap);
}

        // Animate ring fill + percent counter
        setTimeout(function() {
            var ringFill = document.querySelector('.pe-quiz-ring-fill');
            var pctEl = document.querySelector('.pe-quiz-ring-pct');
            if (ringFill) {
 ringFill.style.strokeDashoffset = offset;
}
            if (pctEl) {
                var target = parseInt(pctEl.getAttribute('data-target'), 10);
                var duration = 1200;
                var startTs = null;
                /**
                 *
                 * @param {*} ts
                 */
                // eslint-disable-next-line no-inner-declarations
                function animCount(ts) {
                    if (!startTs) {
 startTs = ts;
}
                    var elapsed = ts - startTs;
                    var progress = Math.min(elapsed / duration, 1);
                    var eased = 1 - Math.pow(1 - progress, 3);
                    pctEl.textContent = Math.round(eased * target) + '%';
                    if (progress < 1) {
 requestAnimationFrame(animCount);
}
                }
                requestAnimationFrame(animCount);
            }
        }, 60);

        // Bind action buttons
        var retake = document.getElementById('pe-quiz-retake-btn');
        var back = document.getElementById('pe-quiz-back-btn');
        // Wrapped, not passed directly: addEventListener would hand showQuiz the click
        // event as its retryWrongOnly argument, which is truthy.
        if (retake) {
 retake.addEventListener('click', function() {
 showQuiz(false);
});
}
        var retryWrong = document.getElementById('pe-quiz-retry-wrong-btn');
        if (retryWrong) {
 retryWrong.addEventListener('click', function() {
 showQuiz(true);
});
}
        if (back) {
 back.addEventListener('click', function() {
            stopQuizAudio();
            var o = document.getElementById('pe-quiz-overlay');
            if (o) {
 o.style.display = 'none';
}
            // FIX-BACK-TO-SLIDES-FIRST: navigate to slide 0 so student
            // always returns to the beginning, not the last slide they saw.
            currentSlide = 0;
            var totalSlides = manifest && manifest.slides ? manifest.slides.length : 1;
            showSlide(currentSlide, totalSlides, false);
        });
}
        var certQuizBtn = document.getElementById('pe-quiz-cert-btn');
        if (certQuizBtn) {
 certQuizBtn.addEventListener('click', showCertificate);
}
    }

    /**
     *
     */
    function showCertificate() {
        if (!canAdvanceFromSlide(currentSlide, manifest.slides)) {
 return;
}
        if (!cfg.enableCertificate || isBuilderPreviewMode) {
 return;
}
        // FEAT-PASS-MARK-WIRED: when the activity has a quiz, the certificate is only
        // available to a student who has met the pass mark. Previously showCertificate()
        // checked only enableCertificate, so a 0% score could still print a certificate.
        if (quizQuestions.length > 0 && !quizPassed) {
 return;
}

        // Re-show if already built
        var existing = document.getElementById('pe-cert-overlay');
        if (existing) {
            existing.style.display = '';
            return;
        }

        var overlay = document.createElement('div');
        overlay.id = 'pe-cert-overlay';
        overlay.className = 'pe-cert-overlay';
        document.body.appendChild(overlay);
        renderInto(overlay, 'player_certificate', {
            accentcolor: cfg.accentColor || '#3b82f6',
            sitename: txt(cfg.siteName),
            logourl: cfg.siteLogoUrl || '',
            studentname: cfg.studentName || langStr('pl_cert_student'),
            activityname: txt(cfg.activityName),
            cpdpoints: Math.max(0, parseInt(cfg.cpdPoints, 10) || 0),
            // The issue date is formatted by Moodle in the user's language and time zone (view.php).
            issued: langStr('pl_cert_issued', cfg.issuedDate || ''),
            authorised: langStr('pl_cert_authorised', cfg.siteName || ''),
            candownload: !!cfg.certificatePdf
        }).then(function(shown) {
            if (shown) {
                certificateDrawn(overlay);
            } else {
                overlay.remove();
            }
            return shown;
        }).catch(Notification.exception);
    }

    /**
     * Connect a certificate that has just been drawn.
     *
     * @param {HTMLElement} overlay the certificate overlay
     */
    function certificateDrawn(overlay) {

        var closeFunc = function() {
 overlay.style.display = 'none';
};
        var closeBtnEl = document.getElementById('pe-cert-close-btn');
        var backdropEl = document.getElementById('pe-cert-backdrop');
        if (closeBtnEl) {
 closeBtnEl.addEventListener('click', closeFunc);
}
        if (backdropEl) {
 backdropEl.addEventListener('click', closeFunc);
}

        var dlBtn = document.getElementById('pe-cert-download-btn');
        if (dlBtn) {
 dlBtn.addEventListener('click', function() {
            printCertificate(overlay);
        });
}

        certificateShown = true;
    }

    /**
     * Print the certificate only. The print rules in styles.css apply only while the
     * pe-printing class is on <html> and <body>, so printing any other page is unaffected.
     *
     * @param {HTMLElement} overlay the certificate overlay
     */
    function printCertificate(overlay) {
        var root = document.documentElement;
        var pagestyle = document.createElement('style');
        pagestyle.id = 'pe-cert-page-style';
        pagestyle.textContent = '@page { size: landscape; margin: 0; }';
        var done = false;
        var cleanup = function() {
            if (done) {
                return;
            }
            done = true;
            root.classList.remove('pe-printing');
            document.body.classList.remove('pe-printing');
            overlay.classList.remove('pe-cert-printing');
            if (pagestyle.parentNode) {
                pagestyle.parentNode.removeChild(pagestyle);
            }
            window.removeEventListener('afterprint', cleanup);
        };
        document.head.appendChild(pagestyle);
        root.classList.add('pe-printing');
        document.body.classList.add('pe-printing');
        overlay.classList.add('pe-cert-printing');
        window.addEventListener('afterprint', cleanup);
        window.print();
        // Browsers whose print() returns before the dialog closes still fire afterprint.
        if (!('onafterprint' in window)) {
            cleanup();
        }
    }

    return {init: init};
});
/* jshint ignore:end */
