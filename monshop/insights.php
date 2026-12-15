<?php
defined('ABSPATH')&&mp_staff()||exit;
$series=[];$step=$days===90?10:($days===30?3:1);
$first=current_datetime()->modify('-'.($days-1).' days');
for($i=0;$i<$days;$i+=$step){
 $sum=0;
 for($j=0;$j<$step;$j++)$sum+=$daily[$first->modify('+'.($i+$j).' days')->format('Y-m-d')]??0;
 $start=$first->modify('+'.$i.' days')->format('d/m');
 $end=$first->modify('+'.($i+$step-1).' days')->format('d/m');
 $series[]=[$start,$step===1?$start:$start.' – '.$end,$sum];
}
$peak=max(1,max(array_column($series,2)));
?>
<section class="insights">
<div class="plot">
<div class="plot-head"><div><small>Đơn hoàn thành sau hoàn tiền</small><h2><?=ms_price($revenue)?></h2></div><small><?=$step===1?'Theo ngày':$step.' ngày / cột'?></small></div>
<div class="columns" aria-label="Giá trị đơn hoàn thành theo kỳ"><?php foreach($series as $i=>[$label,$range,$sum]):?>
<button type="button" class="column" aria-pressed="<?=$i===count($series)-1?'true':'false'?>" data-range="<?=esc_attr($range)?>" data-value="<?=esc_attr(html_entity_decode(wp_strip_all_tags(wc_price($sum)),ENT_QUOTES,'UTF-8'))?>" aria-label="<?=esc_attr($range.' · '.number_format_i18n($sum,0).' đồng')?>"><span><i style="--h:<?=min(100,round(100*max(0,$sum)/$peak,2))?>%;--n:<?=$i?>"></i></span><small><?=$label?></small></button>
<?php endforeach;?></div>
<output class="readout" aria-live="polite"><?=esc_html($range)?> · <?=ms_price($sum)?></output>
</div>
<div class="stats"><?php foreach($metrics as $l=>$n)echo '<div><small>'.$l.'</small><h2>'.$n.'</h2></div>';?></div>
</section>
<div class="ledger"><span>Từ <?=esc_html(wp_date('d/m/Y',strtotime($from)))?> · Đã hoàn <?=ms_price($refund)?></span><span>Chờ đối soát COD · <?=intval($cod_count)?> đơn đã giao · <?=ms_price($cod_pending)?> trước phí vận chuyển</span></div>
