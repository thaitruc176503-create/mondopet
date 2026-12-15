<?php
defined('ABSPATH') || exit;
final class MondoPlay_V2_Simulation {
    public static function run(int $count): array {
        if ($count<1||$count>10000) throw new InvalidArgumentException('Invalid sample size');
        $rules=require __DIR__.'/legacy-rules-baseline.php';
        $outcomes=$rules['outcomes']; $sum=array_sum(array_column($outcomes,'weight'));
        if ($sum!==1000000) throw new RuntimeException('Odds must total 100%');
        $counts=array_fill_keys(array_column($outcomes,'id'),0);
        $cost=0;
        for($i=0;$i<$count;$i++){
            $n=random_int(1,$sum);
            foreach($outcomes as $slot){
                $n-=$slot['weight'];
                if($n<=0){$counts[$slot['id']]++;if($slot['type']==='voucher')$cost+=$slot['amount'];break;}
            }
        }
        return ['count'=>$count,'counts'=>$counts,'voucher_face_value'=>$cost,'gift_count'=>$counts['gift']];
    }
    public static function page(): void {
        if(!current_user_can('manage_options')) wp_die('Forbidden');
        $rules=require __DIR__.'/legacy-rules-baseline.php';
        $result=null;
        if($_SERVER['REQUEST_METHOD']==='POST'){
            check_admin_referer('mp2_simulate');
            $n=(int)($_POST['sample']??0);
            if(in_array($n,[100,1000,10000],true)) $result=self::run($n);
        }
        echo '<div class="wrap"><h1>MondoPlay 2.0 – Kiểm tra tỷ lệ</h1><p>Tỷ lệ đã chốt. Chỉ mô phỏng lựa chọn ô, không ghi dữ liệu khách, không cấp voucher, không trừ kho. Chưa mô phỏng giới hạn tồn kho hoặc ngân sách.</p><form method="post">';
        wp_nonce_field('mp2_simulate');
        echo '<select name="sample"><option>100</option><option>1000</option><option>10000</option></select>';
        submit_button('Mô phỏng'); echo '</form><table class="widefat"><thead><tr><th>Ô</th><th>Tỷ lệ</th><th>Số lần trúng thử</th></tr></thead><tbody>';
        foreach($rules['outcomes'] as $slot) echo '<tr><td>'.esc_html($slot['id']).'</td><td>'.esc_html(number_format($slot['weight']/10000,3)).'%</td><td>'.esc_html($result?$result['counts'][$slot['id']]:'—').'</td></tr>';
        echo '</tbody></table>';
        if($result)echo '<p>Mệnh giá voucher mô phỏng: '.esc_html(number_format_i18n($result['voucher_face_value'])).' VND; quà đặc biệt: '.esc_html($result['gift_count']).'</p>';
        echo '</div>';
    }
}
add_action('admin_menu',function(){add_management_page('MondoPlay – Mô phỏng','MondoPlay – Mô phỏng','manage_options','mondoplay-v2-simulation',['MondoPlay_V2_Simulation','page']);});
