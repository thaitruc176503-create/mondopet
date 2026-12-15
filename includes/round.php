<?php
// Pure rule engine. No WordPress dependency. No money, vouchers or stock mutations here.
final class MondoPlay_V2_Round {
    const LIMIT = 1000000000000;
    private static function uint($v) {
        if (!(is_int($v) || (is_string($v) && ctype_digit($v))) || $v < 0 || $v > self::LIMIT) throw new InvalidArgumentException('Invalid balance');
        return (int)$v;
    }
    private static function add($a,$b) { return self::uint($a+$b); }
    public static function play(array $player,array $teams,array $outcomes,?callable $draw=null): array {
        if (!isset($teams['dog'],$teams['cat']) || count($teams)!==2 || !in_array($player['team']??null,array('dog','cat'),true)) throw new InvalidArgumentException('Invalid team');
        $own=$player['team']; $other=$own==='dog'?'cat':'dog';
        $player['points']=self::uint($player['points']);
        $player['spins']=self::uint($player['spins']);
        if (!$player['spins']) throw new DomainException('No spins left');
        foreach ($teams as &$team) {
            $team=array('points'=>self::uint($team['points']), 'shields'=>self::uint($team['shields']));
        }
        unset($team);
        if (!$outcomes || count($outcomes)>40) throw new InvalidArgumentException('Invalid outcomes');
        $total=0; $seen=array();
        foreach ($outcomes as $slot) {
            if (!is_array($slot) || !is_string($slot['id']??null) || !preg_match('/^[a-z0-9_-]{1,32}$/D',$slot['id']) || isset($seen[$slot['id']])) throw new InvalidArgumentException('Invalid outcome id');
            $seen[$slot['id']]=true;
            if (!in_array($slot['type']??null,array('points','shield','steal','attack','extra_spin'),true)) throw new InvalidArgumentException('Unsupported reward type');
            if (!is_int($slot['weight']??null) || $slot['weight']<1 || $slot['weight']>1000000 || !is_int($slot['amount']??null) || $slot['amount']<1 || $slot['amount']>1000000) throw new InvalidArgumentException('Invalid reward amount or weight');
            $total+=$slot['weight'];
        }
        $n=$draw?$draw(1,$total):random_int(1,$total);
        if (!is_int($n)||$n<1||$n>$total) throw new RuntimeException('Invalid random draw');
        foreach ($outcomes as $slot) { $n-=$slot['weight']; if ($n<=0) break; }
        $player['spins']--;
        $amount=$slot['amount']; $blocked=false; $actual=$amount;
        switch ($slot['type']) {
            case 'points':
                $player['points']=self::add($player['points'],$amount);
                $teams[$own]['points']=self::add($teams[$own]['points'],$amount);
                break;
            case 'shield':
                $teams[$own]['shields']=self::add($teams[$own]['shields'],$amount);
                break;
            case 'steal':
            case 'attack':
                if ($teams[$other]['shields']>0) {
                    $teams[$other]['shields']--; $blocked=true; $actual=0; break;
                }
                $actual=min($amount,$teams[$other]['points']);
                $teams[$other]['points']-=$actual;
                if ($slot['type']==='steal') $teams[$own]['points']=self::add($teams[$own]['points'],$actual);
                break;
            case 'extra_spin':
                $player['spins']=self::add($player['spins'],$amount); break;
        }
        return array('player'=>$player,'teams'=>$teams,'result'=>array('id'=>$slot['id'],'type'=>$slot['type'],'amount'=>$actual,'blocked'=>$blocked));
    }
}
