<?php
// GET  /api/campaigns — list (?status, ?q)
// POST /api/campaigns — create { name, description?, start_date?, end_date?, status?, platforms?, budget? }

declare(strict_types=1);

require_once __DIR__ . '/../../middleware/auth-middleware.php';
require_once __DIR__ . '/../../middleware/validation.php';
require_once __DIR__ . '/../../models/ActivityLog.php';

auth_required();
$admin = auth_required();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $where = ['1=1'];
    $args  = [];
    $status = input('status');
    if ($status) { $where[] = 'c.status = ?'; $args[] = $status; }
    $q = sanitize_string(input('q'), 100);
    if ($q) { $where[] = 'c.name ILIKE ?'; $args[] = "%$q%"; }
    $whereSql = implode(' AND ', $where);

    $stmt = db()->prepare(
        "SELECT c.*,
                (SELECT COUNT(*) FROM social_posts p WHERE p.campaign_id = c.id) AS posts_count,
                ad.name AS created_by_name
         FROM campaigns c LEFT JOIN admins ad ON ad.id = c.created_by
         WHERE $whereSql ORDER BY c.created_at DESC"
    );
    $stmt->execute($args);

    success_response('Campaigns retrieved', ['items' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    require_fields(['name']);

    $name  = sanitize_string(input('name'), 255);
    $desc  = sanitize_string(input('description'), 5000);
    $start = validate_date('start_date');
    $end   = validate_date('end_date');
    $status = in_array(input('status'), ['draft','active','paused','completed','archived'], true)
              ? input('status') : 'draft';
    $platforms = input('platforms');
    $platforms = is_array($platforms) ? '{' . implode(',', array_map(fn($p) => '"' . preg_replace('/[^a-z]/', '', strtolower((string)$p)) . '"', $platforms)) . '}' : '{}';
    $budget = input('budget');
    $budget = $budget !== null && $budget !== '' ? (float) $budget : null;

    $stmt = db()->prepare(
        'INSERT INTO campaigns (name, description, start_date, end_date, status, platforms, budget, created_by)
         VALUES (?, ?, ?, ?, ?, ?::text[], ?, ?) RETURNING id'
    );
    $stmt->execute([$name, $desc, $start, $end, $status, $platforms, $budget, (int) $admin['id']]);
    $id = (int) $stmt->fetchColumn();

    ActivityLog::log((int) $admin['id'], 'campaign.create', 'campaign', $id, "Created campaign \"$name\"");
    success_response('Campaign created', ['id' => $id], 201);
}

error_response('Method not allowed', 405);
