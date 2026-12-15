<?php
// Pure presentation mapping. Never determines prize probability.
final class MondoPlay_V2_Dice {
    const FACES = ['p10'=>[1,1,1],'p25'=>[1,1,2],'p50'=>[1,1,3],'p100'=>[1,1,4],'e2'=>[2,2,3],'e3'=>[2,2,4],'e5'=>[2,2,5],'a20'=>[3,3,3],'a50'=>[3,3,4],'s20'=>[4,4,4],'shield'=>[2,2,2],'v5'=>[5,5,5],'v20'=>[5,5,6],'gift'=>[6,6,6]];
    const LABELS = ['p10'=>'+10 điểm','p25'=>'+25 điểm','p50'=>'+50 điểm','p100'=>'+100 điểm','e2'=>'+2 năng lượng','e3'=>'+3 năng lượng','e5'=>'+5 năng lượng','a20'=>'Tấn công 20','a50'=>'Tấn công 50','s20'=>'Trộm 20 điểm','shield'=>'Khiên bảo vệ','v5'=>'Voucher 5K','v20'=>'Voucher 20K','gift'=>'Quà đặc biệt'];
    public static function faces(string $id): array {
        if (!isset(self::FACES[$id])) throw new InvalidArgumentException('Unmapped outcome');
        return self::FACES[$id];
    }
    public static function draw(array $outcomes, ?callable $draw=null): array {
        $total=0; $seen=[];
        foreach ($outcomes as $slot) {
            $id=$slot['id']??'';
            if (!isset(self::FACES[$id]) || isset($seen[$id]) || !is_int($slot['weight']??null) || $slot['weight']<1) throw new InvalidArgumentException('Invalid odds');
            $seen[$id]=true; $total+=$slot['weight'];
        }
        if ($total!==1000000 || count($seen)!==count(self::FACES)) throw new InvalidArgumentException('Incomplete odds');
        $n=$draw?$draw(1,$total):random_int(1,$total);
        if (!is_int($n)||$n<1||$n>$total) throw new InvalidArgumentException('Invalid draw');
        foreach ($outcomes as $slot) {
            $n-=$slot['weight'];
            if ($n<=0) return ['id'=>$slot['id'],'faces'=>self::faces($slot['id']),'effect'=>$slot['type'],'label'=>self::LABELS[$slot['id']]];
        }
        throw new LogicException('No outcome');
    }
}
