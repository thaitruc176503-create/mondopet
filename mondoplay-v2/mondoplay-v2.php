<?php
/**
 * Plugin Name: MondoPlay Core 2.0
 * Description: New game core. Migration and cutover are deliberately disabled until legacy data is verified.
 * Version: 2.0.1-recovery
 */
defined('ABSPATH') || exit;
require_once __DIR__ . '/includes/round.php';
require_once __DIR__ . '/includes/wheel.php';
require_once __DIR__ . '/includes/welcome.php';
require_once __DIR__ . '/includes/preview.php';
// Recovery defaults: no public HTML hooks or mutations of the old reward ledger.
if (defined('MONDOPLAY_LIVE14_VERIFIED') && MONDOPLAY_LIVE14_VERIFIED === true) {
    require_once __DIR__ . '/includes/home.php';
    require_once __DIR__ . '/includes/live-route.php';
    require_once __DIR__ . '/includes/remove-lobby.php';
    require_once __DIR__ . '/includes/early-fix.php';
    require_once __DIR__ . '/includes/shared-legacy.php';
}
require_once __DIR__ . '/includes/live14-ledger.php';
require_once __DIR__ . '/includes/live14-ui.php';
require_once __DIR__ . '/includes/source-export.php';
require_once __DIR__ . '/includes/simulation.php';

final class MondoPlay_V2 {
    public static function table($suffix) {
        global $wpdb;
        return $wpdb->prefix . 'mondoplay_v2_' . $suffix;
    }
    public static function install() {
        global $wpdb;
        require_once ABSPATH . 'wp-admin/includes/upgrade.php';
        $collation = $wpdb->get_charset_collate();
        $players = self::table('players');
        $teams = self::table('teams');
        $ledger = self::table('ledger');
        dbDelta("CREATE TABLE $players (
            user_id bigint unsigned NOT NULL,
            team varchar(8) NOT NULL,
            points bigint unsigned NOT NULL,
            spins bigint unsigned NOT NULL,
            streak bigint unsigned NOT NULL,
            streak_level varchar(100) NOT NULL,
            last_checkin varchar(32) NOT NULL,
            PRIMARY KEY  (user_id),
            KEY team (team)
        ) ENGINE=InnoDB $collation;");
        dbDelta("CREATE TABLE $teams (
            team varchar(8) NOT NULL,
            points bigint unsigned NOT NULL,
            shields bigint unsigned NOT NULL,
            PRIMARY KEY  (team)
        ) ENGINE=InnoDB $collation;");
        dbDelta("CREATE TABLE $ledger (
            id bigint unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint unsigned NOT NULL,
            request_id varchar(64) NOT NULL,
            config_version varchar(64) NOT NULL,
            outcome longtext NOT NULL,
            created_at datetime NOT NULL,
            PRIMARY KEY  (id),
            UNIQUE KEY player_request (user_id,request_id),
            KEY created_at (created_at)
        ) ENGINE=InnoDB $collation;");
    }
    private static function legacy_active() {
        $active = (array) get_option('active_plugins', array());
        $network = is_multisite() ? array_keys((array) get_site_option('active_sitewide_plugins', array())) : array();
        foreach (array_merge($active, $network) as $path) {
            if (preg_match('~^(mondopet-team-addon|mondopet-boss-preview|mondopet-play-ui)/~', $path)) return true;
        }
        return false;
    }
    private static function available() {
        // Fail closed. No automatic import, default balances, or silent reset.
        return defined('MONDOPLAY_V2_CUTOVER') && MONDOPLAY_V2_CUTOVER === true
            && get_option('mondoplay_v2_migration_verified') === 'yes'
            && get_option('mondoplay_v2_fulfillment_verified') === 'yes'
            && !self::legacy_active();
    }
    private static function checked_query($sql) {
        global $wpdb;
        $result = $wpdb->query($sql);
        if ($result === false) throw new RuntimeException('Storage error');
        return $result;
    }
    private static function transactional_tables() {
        global $wpdb;
        foreach (array('players','teams','ledger') as $suffix) {
            $row = $wpdb->get_row($wpdb->prepare('SHOW TABLE STATUS WHERE Name = %s', self::table($suffix)), ARRAY_A);
            if (!$row || strcasecmp($row['Engine'], 'InnoDB') !== 0) return false;
        }
        return true;
    }
    public static function routes() {
        register_rest_route('mondoplay/v2', '/spin', array(
            'methods' => 'POST', 'callback' => array(__CLASS__, 'spin'),
            'permission_callback' => function($request) {
                return is_user_logged_in() && wp_verify_nonce($request->get_header('X-WP-Nonce'), 'wp_rest');
            },
            'args' => array('request_id' => array('required'=>true,'type'=>'string','validate_callback'=>function($v) {
                return is_string($v) && preg_match('/^[a-zA-Z0-9_-]{16,64}$/D', $v);
            }))
        ));
    }
    public static function spin($request) {
        global $wpdb;
        if (!self::available() || !self::transactional_tables()) return new WP_Error('mp_locked','MondoPlay mới chưa được chuyển đổi dữ liệu.',array('status'=>503));
        $uid = get_current_user_id();
        $rid = $request->get_param('request_id');
        $p = self::table('players'); $t = self::table('teams'); $l = self::table('ledger');
        try {
            self::checked_query('START TRANSACTION');
            // Global deterministic lock order, including both team balances.
            $teams = $wpdb->get_results("SELECT * FROM $t ORDER BY team FOR UPDATE", ARRAY_A);
            if (!is_array($teams) || count($teams) !== 2) throw new RuntimeException('Missing team data');
            $team = array_column($teams, null, 'team');
            $player = $wpdb->get_row($wpdb->prepare("SELECT * FROM $p WHERE user_id=%d FOR UPDATE", $uid), ARRAY_A);
            if (!$player) throw new RuntimeException('Unmigrated player');
            $prior = $wpdb->get_var($wpdb->prepare("SELECT outcome FROM $l WHERE user_id=%d AND request_id=%s", $uid, $rid));
            if ($wpdb->last_error) throw new RuntimeException('Ledger read error');
            if ($prior !== null) {
                $response = json_decode($prior, true, 512, JSON_THROW_ON_ERROR);
                self::checked_query('COMMIT');
                return rest_ensure_response($response);
            }
            $rules = get_option('mondoplay_v2_rules');
            if (!is_array($rules) || ($rules['approved_for_live'] ?? false) !== true || empty($rules['version']) || strlen($rules['version'])>64) throw new RuntimeException('Rules not approved');
            $next = MondoPlay_V2_Round::play($player, $team, $rules['outcomes'] ?? array());
            foreach ($next['teams'] as $name=>$balance) {
                if ($wpdb->update($t, array('points'=>$balance['points'],'shields'=>$balance['shields']), array('team'=>$name), array('%d','%d'), array('%s')) === false) throw new RuntimeException('Team update error');
            }
            if ($wpdb->update($p,array('points'=>$next['player']['points'],'spins'=>$next['player']['spins']),array('user_id'=>$uid),array('%d','%d'),array('%d')) === false) throw new RuntimeException('Player update error');
            $response = array('result'=>$next['result'],'points'=>$next['player']['points'],'spins'=>$next['player']['spins'],'team'=>$player['team'],'teams'=>$next['teams']);
            $json = wp_json_encode($response);
            if ($json === false || $wpdb->insert($l,array('user_id'=>$uid,'request_id'=>$rid,'config_version'=>$rules['version'],'outcome'=>$json,'created_at'=>current_time('mysql',true)),array('%d','%s','%s','%s','%s')) !== 1) throw new RuntimeException('Ledger write error');
            self::checked_query('COMMIT');
            return rest_ensure_response($response);
        } catch (Throwable $e) {
            $wpdb->query('ROLLBACK');
            return new WP_Error('mp_spin_failed','Chưa thể xác nhận lượt quay. Hãy thử lại cùng mã giao dịch.',array('status'=>409));
        }
    }
    public static function menu() {
        add_management_page('MondoPlay 2.0','MondoPlay 2.0','manage_options','mondoplay-v2-preflight',array(__CLASS__,'preflight'));
    }
    public static function preflight() {
        if (!current_user_can('manage_options')) wp_die('Forbidden');
        global $wpdb;
        // Read-only, no individual balances or customer identities rendered.
        $pattern = 'mondo|monplay|boss|streak|team|spin|wheel|voucher|shield|flame|reward|check.?in|leaderboard|(^|_)points?($|_)';
        $keys = $wpdb->get_results($wpdb->prepare("SELECT meta_key,COUNT(*) AS records,COUNT(DISTINCT user_id) AS players FROM {$wpdb->usermeta} WHERE LOWER(meta_key) REGEXP %s GROUP BY meta_key ORDER BY meta_key", $pattern),ARRAY_A);
        $options = $wpdb->get_col($wpdb->prepare("SELECT option_name FROM {$wpdb->options} WHERE LOWER(option_name) REGEXP %s ORDER BY option_name",$pattern));
        $tables = $wpdb->get_col('SHOW TABLES');
        echo '<div class="wrap"><h1>MondoPlay 2.0 – Kiểm kê nguồn dữ liệu</h1><p>Chỉ đọc. Danh sách gợi ý, chưa phải bản đồ chuyển đổi được xác minh. Không hiển thị giá trị cá nhân.</p>';
        echo '<p>Game cũ: '.(self::legacy_active()?'đang hoạt động':'không phát hiện đang hoạt động').'; lõi mới: '.(self::available()?'đã được mở khóa':'đang khóa').'</p>';
        echo '<h2>Meta khách hàng</h2><table class="widefat"><thead><tr><th>Khóa</th><th>Bản ghi</th><th>Tài khoản</th></tr></thead><tbody>';
        foreach ((array)$keys as $row) echo '<tr><td>'.esc_html($row['meta_key']).'</td><td>'.esc_html($row['records']).'</td><td>'.esc_html($row['players']).'</td></tr>';
        echo '</tbody></table><h2>Tên tùy chọn</h2><ul>';
        foreach ((array)$options as $name) echo '<li>'.esc_html($name).'</li>';
        echo '</ul><h2>Tên bảng liên quan</h2><ul>';
        foreach ((array)$tables as $name) if (strpos($name,$wpdb->prefix)===0 && preg_match('/'.$pattern.'/i',substr($name,strlen($wpdb->prefix)))) echo '<li>'.esc_html($name).'</li>';
        echo '</ul><p>Không tự nhập dữ liệu, xóa plugin, bật mở bán hoặc phát thưởng.</p></div>';
    }
}
register_activation_hook(__FILE__,array('MondoPlay_V2','install'));
add_action('rest_api_init',array('MondoPlay_V2','routes'));
add_action('admin_menu',array('MondoPlay_V2','menu'));
