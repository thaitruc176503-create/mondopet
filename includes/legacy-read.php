<?php
defined('ABSPATH') || exit;
/**
 * Transitional read-only adapter. The live legacy state remains authoritative.
 * Never use QA ledger mpqa_ledger_v1 as customer balance.
 */
final class MondoPlay_V2_Legacy {
    public static function available(): bool {
        foreach (['mpts_state','mpts_tables','mptr_table','mptr_week','mptr_settings','mptr_eligible','mpw_customer','mpp_frame_allowed'] as $fn) {
            if (!function_exists($fn)) return false;
        }
        return true;
    }
    public static function current(): array {
        if (!self::available()) throw new RuntimeException('Legacy provider unavailable');
        $uid=get_current_user_id();
        $state=mpts_state();
        if (!is_array($state) || !isset($state['scores']) || !is_array($state['scores'])) throw new RuntimeException('Legacy state unavailable');
        $scores=[];
        foreach (['dog','cat'] as $team) {
            $value=$state['scores'][$team]??null;
            if (!is_numeric($value) || $value<0) throw new RuntimeException('Unverified team score');
            $scores[$team]=(int)$value;
        }
        $result=['scores'=>$scores,'team'=>null,'streak'=>null,'avatar_frame'=>null,'remaining'=>null,'week'=>null,'customer'=>false];
        if (!$uid || !mpw_customer($uid)) return $result;
        $result['customer']=true;
        $team=$state['team']??null;
        if (in_array($team,['dog','cat'],true)) $result['team']=$team;
        $streak=$state['streak']??null;
        if (is_numeric($streak)&&$streak>=0) $result['streak']=(int)$streak;
        $candidate=(string)get_user_meta($uid,'mpp_avatar_frame',true);
        if ($candidate==='xmas' || (in_array($candidate,['dog','cat'],true)&&$team&&mpp_frame_allowed($candidate,$team,0))) $result['avatar_frame']=$candidate;
        $week=mptr_week();
        $elig=mptr_eligible($uid,$week,mptr_settings());
        $result['week']=$week;
        if (is_array($elig)&&isset($elig['remaining'])&&is_numeric($elig['remaining'])&&$elig['remaining']>=0) $result['remaining']=(int)$elig['remaining'];
        return $result;
    }
}
