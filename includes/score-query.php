<?php
// Pure transformation: no WordPress or database calls, and no mutable state.
function mp2_rewrite_score_sql(string $sql, string $table): string {
    if (!preg_match('/^[A-Za-z0-9_]+$/D', $table)) return $sql;
    $prefix = "SELECT prize,SUM(value) n FROM $table WHERE status='issued' AND prize IN ('team_points_dog','team_points_cat') AND ";
    $suffix = ' GROUP BY prize';
    if (!str_starts_with($sql, $prefix) || !str_ends_with($sql, $suffix)) return $sql;
    $where = substr($sql, strlen($prefix), -strlen($suffix));
    if (!preg_match("~^\\(\\(kind IN \\('spin','mission'\\) AND created_at >= '[0-9 :\-]+' AND created_at < '[0-9 :\-]+'\\) OR \\(kind='daily' AND week='[0-9\-]+'\\)\\)$~D", $where)) return $sql;
    return "SELECT CONCAT('team_points_',RIGHT(prize,3)) prize,SUM(CASE WHEN prize IN ('team_debit_dog','team_debit_cat') THEN -CAST(value AS SIGNED) ELSE CAST(value AS SIGNED) END) n FROM $table WHERE status='issued' AND prize IN ('team_points_dog','team_points_cat','team_debit_dog','team_debit_cat') AND $where GROUP BY RIGHT(prize,3)";
}
