<?php
/**
 * Plugin Name: MondoPlay Core 2.0
 * Description: MondoPlay Gacha with MONDO signature Three.js Gacha with illustrated 2D mascot sprites and existing reward ledger.
 * Version: 2.0.16-illustrated
 */
defined('ABSPATH') || exit;
require_once __DIR__ . '/includes/wheel.php';
// Owner-authorized cutover; server health and transactional checks still fail closed.
define('MONDOPLAY_LIVE14_REQUESTED',true);
require_once __DIR__ . '/includes/live14-ledger.php';
require_once __DIR__ . '/includes/missions-v2.php';
require_once __DIR__ . '/includes/shared-missions.php';
require_once __DIR__ . '/includes/screen-data.php';
require_once __DIR__ . '/includes/recovery-game.php';
require_once __DIR__ . '/includes/home-polish.php';
require_once __DIR__ . '/includes/reward-readiness.php';
