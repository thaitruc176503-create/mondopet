<?php
defined('ABSPATH') || exit;
/**
 * One-time welcome credit for the new core. Only callable from a verified
 * early-access enrollment workflow after a reconciled migration.
 * No login hook, automatic retroactive grant, or legacy writes.
 */
final class MondoPlay_V2_Welcome {
    public static function amount(): int {
        $n=get_option('mondoplay_v2_welcome_spins',50);
        if (!is_numeric($n)||!preg_match('/^[0-9]+$/D',(string)$n)||(int)$n>1000) throw new RuntimeException('Invalid welcome amount');
        return (int)$n;
    }
    public static function grant(int $uid): array {
        global $wpdb;
        if (!defined('MONDOPLAY_V2_CUTOVER') || MONDOPLAY_V2_CUTOVER!==true || get_option('mondoplay_v2_migration_verified')!=='yes') throw new RuntimeException('Cutover locked');
        // Must be set by the future verified enrollment/migration adapter,
        // not by a client request. Old unclassified accounts fail closed.
        if ($uid<1 || get_user_meta($uid,'mondoplay_v2_verified_new_early_access',true)!=='yes') throw new RuntimeException('Enrollment not verified');
        foreach (array_merge((array)get_option('active_plugins',[]),is_multisite()?array_keys((array)get_site_option('active_sitewide_plugins',[])):[]) as $path) {
            if (preg_match('~^(mondopet-team-addon|mondopet-boss-preview)/~',$path)) throw new RuntimeException('Legacy writers active');
        }
        $p=MondoPlay_V2::table('players'); $l=MondoPlay_V2::table('ledger');
        foreach ([$p,$l] as $table) {
            $s=$wpdb->get_row($wpdb->prepare('SHOW TABLE STATUS WHERE Name=%s',$table),ARRAY_A);
            if (!$s||strcasecmp($s['Engine'],'InnoDB')!==0) throw new RuntimeException('Transactional storage required');
        }
        if ($wpdb->query('START TRANSACTION')===false) throw new RuntimeException('Cannot start transaction');
        try {
            $player=$wpdb->get_row($wpdb->prepare("SELECT spins FROM $p WHERE user_id=%d FOR UPDATE",$uid),ARRAY_A);
            if (!$player) throw new RuntimeException('Player not provisioned');
            $rid='welcome_early_access_v1';
            $old=$wpdb->get_var($wpdb->prepare("SELECT outcome FROM $l WHERE user_id=%d AND request_id=%s",$uid,$rid));
            if ($wpdb->last_error) throw new RuntimeException('Ledger unavailable');
            if ($old!==null) $result=json_decode($old,true,512,JSON_THROW_ON_ERROR);
            else {
                $n=self::amount(); $balance=(int)$player['spins']+$n;
                if ($balance>1000000000000) throw new RuntimeException('Balance out of range');
                if ($wpdb->update($p,['spins'=>$balance],['user_id'=>$uid],['%d'],['%d'])===false) throw new RuntimeException('Credit failed');
                $result=['kind'=>'early_access_welcome','awarded'=>$n,'spins_after'=>$balance];
                if ($wpdb->insert($l,['user_id'=>$uid,'request_id'=>$rid,'config_version'=>'welcome-v1','outcome'=>wp_json_encode($result),'created_at'=>current_time('mysql',true)],['%d','%s','%s','%s','%s'])!==1) throw new RuntimeException('Ledger failed');
            }
            if ($wpdb->query('COMMIT')===false) throw new RuntimeException('Commit failed');
            return $result;
        } catch(Throwable $e) { $wpdb->query('ROLLBACK'); throw $e; }
    }
    public static function register(): void {
        register_setting('mondoplay_v2_welcome','mondoplay_v2_welcome_spins',[
            'type'=>'integer','default'=>50,'sanitize_callback'=>function($v){
                if (!is_scalar($v)||!preg_match('/^[0-9]+$/D',(string)$v)||(int)$v>1000) {
                    add_settings_error('mondoplay_v2_welcome_spins','invalid','Số lượt phải từ 0 đến 1000.');
                    return self::amount();
                }
                return (int)$v;
            }
        ]);
    }
    public static function settings(): void {
        if (!current_user_can('manage_options')) wp_die('Forbidden');
        echo '<div class="wrap"><h1>MondoPlay 2.0 – Đăng ký sớm</h1><p>Cấu hình bản mới; chưa áp dụng vào chương trình cũ. Không cộng hồi tố.</p>';
        settings_errors();
        echo '<form method="post" action="options.php">';
        settings_fields('mondoplay_v2_welcome');
        echo '<label>Số lượt thưởng <input type="number" name="mondoplay_v2_welcome_spins" min="0" max="1000" value="'.esc_attr(self::amount()).'" required></label>';
        submit_button();
        echo '</form></div>';
    }
}
add_action('admin_init',['MondoPlay_V2_Welcome','register']);
add_action('admin_menu',function(){add_options_page('MondoPlay – Đăng ký sớm','MondoPlay – Đăng ký sớm','manage_options','mondoplay-v2-welcome',['MondoPlay_V2_Welcome','settings']);});
